import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ShieldAlert, CheckCircle2, Sparkles, AlertTriangle, Info, ImagePlus, Camera, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { WASTE_ITEMS, WASTE_CATEGORIES, searchWasteItems, findWasteItem } from '../data/wasteItems';
import { askEcoAiAssistant, identifyWastePhoto, logWasteIdentification } from '../services/ecoService';
import { validateWastePhoto } from '../utils/photoValidation';
import WasteResult from '../components/WasteResult';

export default function WasteGuide() {
  const { session } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedItem, setSelectedItem] = useState(null);
  const [loggedIds, setLoggedIds] = useState(() => new Set());
  const [logging, setLogging] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [aiGuidance, setAiGuidance] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFallback, setAiFallback] = useState('');
  const [aiError, setAiError] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoResult, setPhotoResult] = useState(null);
  const aiCache = useRef(new Map());
  const requestId = useRef(0);
  const photoInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreviewUrl('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile]);

  const knowledgeMatches = useMemo(
    () => query.trim() ? searchWasteItems(query) : [],
    [query]
  );

  const filteredItems = useMemo(() => {
    return searchWasteItems(query).filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCategory) return false;
      return true;
    });
  }, [query, selectedCategory]);

  const handleSelectItem = (item) => {
    requestId.current += 1;
    setAiLoading(false);
    setSelectedItem(item);
    setAiGuidance(null);
    setAiFallback('');
    setAiError('');
    setStatusMsg('');
    setErrorMsg('');
  };

  const handleAiSearch = async (event) => {
    event.preventDefault();
    const itemQuery = query.trim();
    if (!itemQuery || knowledgeMatches.length > 0 || aiLoading) return;

    const cacheKey = itemQuery.toLocaleLowerCase();
    const cached = aiCache.current.get(cacheKey);
    if (cached) {
      setAiGuidance(cached.guidance);
      setAiFallback(cached.fallback);
      setAiError('');
      return;
    }

    const thisRequest = ++requestId.current;
    setAiGuidance(null);
    setAiFallback('');
    setAiError('');
    setAiLoading(true);
    try {
      const result = await askEcoAiAssistant({
        message: itemQuery,
        accessToken: session?.access_token,
        task: 'waste_guidance'
      });
      if (thisRequest !== requestId.current) return;
      if (result.mode === 'fallback' || !result.wasteGuidance) {
        const fallback = [result.fallbackReason, result.response].filter(Boolean).join(' ') ||
          'AI guidance is unavailable. Check with your local waste authority or an authorized collection service.';
        setAiFallback(fallback);
      } else {
        setAiGuidance(result.wasteGuidance);
        aiCache.current.set(cacheKey, { guidance: result.wasteGuidance, fallback: '' });
      }
    } catch (err) {
      if (thisRequest === requestId.current) {
        setAiError(`${err.message || 'Unable to reach EcoAI.'} No category has been assigned. Check with your local waste authority or an authorized collection service.`);
      }
    } finally {
      if (thisRequest === requestId.current) setAiLoading(false);
    }
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setPhotoResult(null);
    setPhotoError('');
    try {
      validateWastePhoto(file);
    } catch (error) {
      setPhotoFile(null);
      setPhotoError(error.message);
      return;
    }
    setPhotoFile(file);
  };

  const handleIdentifyPhoto = async () => {
    if (!photoFile || photoLoading) return;
    setPhotoLoading(true);
    setPhotoError('');
    setPhotoResult(null);
    try {
      const identification = await identifyWastePhoto({
        file: photoFile,
        accessToken: session?.access_token
      });
      if (!identification) throw new Error('The photo did not return an identification result.');

      if (!identification.isWasteItem) {
        setPhotoResult({ source: 'unclear', identification });
      } else {
        const knowledgeItem = identification.certainty === 'clear'
          ? findWasteItem(identification.itemIdentification)
          : null;
        setPhotoResult({
          source: knowledgeItem ? 'knowledge' : 'ai',
          item: knowledgeItem,
          identification
        });
      }
    } catch (err) {
      setPhotoError(err.message || 'Photo identification failed. Try again or search by item name.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setPhotoResult(null);
    setPhotoError('');
  };

  const handleLogWaste = async (item) => {
    if (loggedIds.has(item.id)) return;
    setErrorMsg('');
    setStatusMsg('');

    try {
      setLogging(true);
      await logWasteIdentification({
        name: item.name,
        category: item.category,
        recommendedAction: item.recommendedAction
      });
      setLoggedIds((prev) => new Set(prev).add(item.id));
      setStatusMsg(`Logged "${item.name}" to Supabase! +10 Eco Points awarded.`);
    } catch (err) {
      setErrorMsg(err.message || 'Could not log waste item.');
    } finally {
      setLogging(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">What are you throwing away?</h1>
        <p className="page-subtitle">
          Get disposal guidance for everyday items. Log verified knowledge-base items to earn +10 Eco Points; AI guidance does not earn points.
        </p>
      </div>

      <div className="card">
        <div className="form-group" style={{ marginBottom: '0.9rem' }}>
          <label className="form-label" htmlFor="waste-search">
            Search an item (e.g., banana peel, plastic bottle, battery, laptop)
          </label>
          <form onSubmit={handleAiSearch} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search
                size={18}
                style={{
                  position: 'absolute',
                  left: '0.85rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-secondary)'
                }}
              />
              <input
                id="waste-search"
                type="text"
                className="form-input"
                style={{ paddingLeft: '2.5rem' }}
                placeholder="Type an item name..."
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  requestId.current += 1;
                  setAiLoading(false);
                  setQuery(val);
                  setSelectedItem(findWasteItem(val));
                  setAiGuidance(null);
                  setAiFallback('');
                  setAiError('');
                  setStatusMsg('');
                  setErrorMsg('');
                }}
              />
            </div>
            {query.trim() && knowledgeMatches.length === 0 && (
              <button type="submit" className="btn btn-secondary" disabled={aiLoading}>
                <Sparkles size={16} />
                <span>{aiLoading ? 'Getting guidance...' : 'Ask EcoAI'}</span>
              </button>
            )}
          </form>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1rem' }}>
          {WASTE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`btn ${selectedCategory === cat ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem' }}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {filteredItems.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.92rem' }}>
              {query.trim() && knowledgeMatches.length === 0
                ? 'No knowledge-base match. Choose Ask EcoAI for AI-generated guidance; it is not verified and does not earn Eco Points.'
                : 'No items match this category and search. Try another category or search term.'}
            </p>
          ) : (
            filteredItems.map((item) => {
              const active = selectedItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`btn ${active ? 'btn-secondary' : 'btn-outline'}`}
                  style={{
                    padding: '0.45rem 0.85rem',
                    fontSize: '0.86rem',
                    borderColor: active ? 'var(--green-primary)' : 'var(--border)'
                  }}
                  onClick={() => handleSelectItem(item)}
                >
                  {item.name}
                </button>
              );
            })
          )}
        </div>
      </div>

      <section className="card" aria-labelledby="waste-photo-title" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
          <div className="stat-icon tone-green"><ImagePlus size={20} /></div>
          <h2 id="waste-photo-title" style={{ fontSize: '1.15rem', margin: 0 }}>Identify Waste from Photo</h2>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0 0 0.9rem' }}>
          Choose an image or take a photo. Use JPEG, PNG, or WebP up to 5 MB. The photo is sent securely for analysis and is not saved by EcoWise.
        </p>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handlePhotoChange}
          disabled={photoLoading}
          style={{ display: 'none' }}
          tabIndex={-1}
          aria-hidden="true"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={handlePhotoChange}
          disabled={photoLoading}
          style={{ display: 'none' }}
          tabIndex={-1}
          aria-hidden="true"
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <button type="button" className="btn btn-outline" onClick={() => photoInputRef.current?.click()} disabled={photoLoading}>
            <ImagePlus size={16} /><span>{photoFile ? 'Replace photo' : 'Choose photo'}</span>
          </button>
          <button type="button" className="btn btn-outline" onClick={() => cameraInputRef.current?.click()} disabled={photoLoading}>
            <Camera size={16} /><span>Take photo</span>
          </button>
          {photoFile && (
            <button type="button" className="btn btn-outline" onClick={handleRemovePhoto} disabled={photoLoading}>
              <X size={16} /><span>Remove photo</span>
            </button>
          )}
        </div>

        {photoPreviewUrl && (
          <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
            <img
              src={photoPreviewUrl}
              alt="Preview of the selected waste item photo"
              style={{ display: 'block', maxWidth: '100%', width: 'min(100%, 360px)', maxHeight: '280px', objectFit: 'contain', borderRadius: 'var(--radius-md)', background: 'var(--bg-page)' }}
            />
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', minWidth: 0, overflowWrap: 'anywhere' }}>
              <div>{photoFile?.name}</div>
              <div>{(photoFile.size / (1024 * 1024)).toFixed(2)} MB</div>
              <button type="button" className="btn btn-primary" style={{ marginTop: '0.75rem' }} onClick={handleIdentifyPhoto} disabled={photoLoading}>
                <Sparkles size={16} /><span>{photoLoading ? 'Identifying...' : 'Identify Waste'}</span>
              </button>
            </div>
          </div>
        )}

        {photoLoading && (
          <div role="status" style={{ marginTop: '0.85rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Analyzing the photo. It is processed temporarily and is not added to chat history.
          </div>
        )}
        {photoError && (
          <div className="alert alert-error" role="alert" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
            <span>{photoError}</span>
          </div>
        )}
      </section>

      {photoResult?.source === 'unclear' && (
        <div className="alert alert-warning" role="status" style={{ marginTop: '1rem' }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            The photo did not clearly show an identifiable waste item. {photoResult.identification.clarificationQuestion} Try a closer, well-lit photo or type the item name in the Waste Guide search. No category or Eco Points have been assigned.
          </span>
        </div>
      )}

      {photoResult?.source === 'knowledge' && (
        <div style={{ marginTop: '1rem' }}>
          <div className="alert alert-success" style={{ marginBottom: '0.75rem' }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              <strong>Knowledge-base guidance</strong> matched to the photo as {photoResult.identification.itemIdentification} ({photoResult.identification.confidence} confidence). The verified Waste Guide entry below is preferred. Points are awarded only if you choose the existing log action.
            </span>
          </div>
          <WasteResult
            item={photoResult.item}
            alreadyLogged={loggedIds.has(photoResult.item.id)}
            logging={logging}
            onLogWaste={handleLogWaste}
          />
        </div>
      )}

      {photoResult?.source === 'ai' && (
        <section className="card" aria-label="AI photo identification and disposal guidance" style={{ marginTop: '1rem', borderColor: '#bae6fd' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.8rem' }}>
            <div>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>AI-generated photo guidance - not knowledge-base verified</span>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.2rem' }}>{photoResult.identification.itemIdentification}</h2>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>Identification confidence: {photoResult.identification.confidence}</span>
            </div>
            <span className={`pill ${photoResult.identification.certainty === 'uncertain' ? 'tone-amber' : 'tone-blue'}`}>
              {photoResult.identification.category}
            </span>
          </div>
          {photoResult.identification.certainty === 'uncertain' && (
            <div className="alert alert-warning" style={{ marginBottom: '0.9rem' }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{photoResult.identification.clarificationQuestion} A clearer photo or item name may help.</span>
            </div>
          )}
          <div className="grid-2" style={{ gap: '0.75rem' }}>
            <GuidanceField title="Reuse or recycling" text={photoResult.identification.reuseOrRecycling} />
            <GuidanceField title="Safe disposal" text={photoResult.identification.safeDisposalInstructions} />
            <GuidanceField title="Precautions" text={photoResult.identification.precautions} />
            <GuidanceField title="Local or authorized collection" text={photoResult.identification.localAuthorizedCollection} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginTop: '0.85rem', color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
            <Info size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>AI photo guidance may be incomplete. Local acceptance rules vary. This result cannot be logged for Eco Points.</span>
          </div>
        </section>
      )}

      {statusMsg && (
        <div className="alert alert-success" style={{ marginTop: '1rem', marginBottom: 0 }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="alert alert-error" style={{ marginTop: '1rem', marginBottom: 0 }}>
          <span>{errorMsg}</span>
        </div>
      )}

      {aiLoading && (
        <div className="card" role="status" style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>
          EcoAI is preparing disposal guidance for {query.trim()}...
        </div>
      )}

      {aiFallback && (
        <div className="alert alert-warning" role="status" style={{ marginTop: '1rem' }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span><strong>AI guidance unavailable:</strong> {aiFallback} No category or Eco Points have been assigned.</span>
        </div>
      )}

      {aiError && (
        <div className="alert alert-warning" role="alert" style={{ marginTop: '1rem' }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{aiError}</span>
        </div>
      )}

      {aiGuidance && (
        <section className="card" aria-label="AI-generated waste guidance" style={{ marginTop: '1.25rem', borderColor: '#bae6fd' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.8rem' }}>
            <div>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>AI-generated guidance - not knowledge-base verified</span>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.2rem' }}>{aiGuidance.itemIdentification}</h2>
            </div>
            <span className={`pill ${aiGuidance.certainty === 'uncertain' ? 'tone-amber' : 'tone-blue'}`}>
              {aiGuidance.category}
            </span>
          </div>
          {aiGuidance.certainty === 'uncertain' && (
            <div className="alert alert-warning" style={{ marginBottom: '0.9rem' }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{aiGuidance.clarificationQuestion || 'More details are needed before suggesting a category.'}</span>
            </div>
          )}
          <div className="grid-2" style={{ gap: '0.75rem' }}>
            <GuidanceField title="Reuse or recycling" text={aiGuidance.reuseOrRecycling} />
            <GuidanceField title="Safe disposal" text={aiGuidance.safeDisposalInstructions} />
            <GuidanceField title="Precautions" text={aiGuidance.precautions} />
            <GuidanceField title="Local collection" text={aiGuidance.localAuthorizedCollection} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginTop: '0.85rem', color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
            <Info size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>AI guidance may be incomplete. Local acceptance rules vary. This result cannot be logged for Eco Points.</span>
          </div>
        </section>
      )}

      {selectedItem && filteredItems.some((item) => item.id === selectedItem.id) && <WasteResult
        item={selectedItem}
        alreadyLogged={selectedItem ? loggedIds.has(selectedItem.id) : false}
        logging={logging}
        onLogWaste={handleLogWaste}
      />}

      <div className="alert alert-warning" style={{ marginTop: '1.25rem' }}>
        <ShieldAlert size={19} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>
          Disposal rules can vary by location. Hazardous items should be handled through authorized
          collection channels.
        </span>
      </div>
    </div>
  );
}

function GuidanceField({ title, text }) {
  return (
    <div style={{ background: 'var(--bg-page)', borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
      <strong style={{ display: 'block', marginBottom: '0.25rem' }}>{title}</strong>
      <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{text}</span>
    </div>
  );
}

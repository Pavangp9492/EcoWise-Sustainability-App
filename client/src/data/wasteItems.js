export const WASTE_CATEGORIES = [
  'All', 'Wet Waste', 'Dry Waste', 'Recyclable', 'E-Waste', 'Donate / Reuse', 'Hazardous Disposal'
];

// Local knowledge base: aliases are deliberately explicit so an unknown item is never guessed.
const records = [
  ['banana-peel','Banana peel','Wet Waste','Place in Wet Waste / Organic Compost Bin','Fruit peels are biodegradable organic matter. Composting them returns nutrients to soil and keeps food waste out of landfills.','Chop peels into smaller pieces to speed up home composting.','fruit,organic,compost,food,peel'],
  ['plastic-bottle','Plastic bottle','Recyclable','Rinse, crush, and place in the Recyclables Bin if accepted locally','Many beverage bottles are PET or HDPE and can be recycled where accepted.','Use a refillable bottle to avoid single-use packaging.','pet,water bottle,soda,drink,plastic'],
  ['cardboard','Cardboard','Recyclable','Flatten clean, dry boxes and place in paper/cardboard recycling','Clean, dry cardboard fibers can be pulped and recycled.','Remove excess tape and keep cardboard dry.','box,shipping,carton,paper,packaging'],
  ['glass-bottle','Glass bottle','Recyclable','Rinse and place in glass recycling; keep unbroken','Glass can be recycled repeatedly where local facilities accept it.','Reuse sturdy jars before recycling.','jar,glass,beverage,sauce'],
  ['aluminum-can','Aluminum can','Recyclable','Empty, rinse lightly, and place in metal recycling','Aluminum recycling saves substantial energy compared with making new metal.','Keep cans empty so other recyclables stay dry.','soda can,tin,metal,drink can,foil'],
  ['iron-scrap','Iron scrap','Recyclable','Keep it with dry waste and give it to an authorized scrap dealer or take it to a metal recycling collection point.','Iron scrap is recyclable metal. Keep it separate from wet waste and use an authorized collection route.','Store sharp or heavy pieces safely while awaiting collection.','iron,iron piece,scrap iron,metal scrap,old iron'],
  ['old-mobile-phone','Old mobile phone','E-Waste','Wipe personal data and use an authorized e-waste collection center or take-back program','Phones contain recoverable metals and components that need specialist handling.','If it works, consider repair, trade-in, or donation first.','smartphone,cellphone,cell phone,iphone,android,electronics,mobile'],
  ['battery','Battery','Hazardous Disposal','Keep batteries separate; use an authorized battery or hazardous-waste collection service. Do not put lithium batteries in household bins.','Battery materials can leak or start fires if damaged or crushed in waste collection.','Use rechargeable batteries when suitable; tape terminals if the collection service advises it.','aa,aaa,lithium,lithium battery,cell,power,toxic,battery pack,button cell'],
  ['old-clothes','Old clothes','Donate / Reuse','Donate clean wearable clothing; use a textile collection service for worn fabric','Reuse extends clothing life and reduces textile waste.','Turn damaged cotton shirts into cleaning cloths.','shirt,jeans,fabric,apparel,shoes,textile,clothing'],
  ['charger','Charger','E-Waste','Take to an authorized e-waste collection point or electronics take-back service','Chargers contain wires and electronic components that need specialist recovery.','Keep a compatible spare and avoid unnecessary replacements.','cable,adapter,usb,cord,wire,power brick'],
  ['laptop','Laptop','E-Waste','Back up and wipe the drive; donate a working device or use an authorized e-waste recycler','Laptops contain batteries, circuit boards, and materials that should be recovered safely.','Repair or upgrade a device when practical.','computer,notebook,pc,macbook,electronics'],
  ['vegetable-scraps','Vegetable scraps','Wet Waste','Compost at home or place in the Wet / Organic Waste Bin','Vegetable trimmings decompose into useful compost.','Freeze clean scraps for broth before composting.','kitchen,peels,greens,food waste,compost'],
  ['paper-cup','Paper cup (plastic-lined)','Dry Waste','Place in dry waste unless a local facility specifically accepts lined cups','Many disposable cups have a lining that standard paper recycling cannot separate.','Bring a reusable cup when possible.','coffee cup,disposable,cup'],
  ['fruit-scraps','Fruit scraps','Wet Waste','Compost or place in the organic waste collection','Fruit scraps are compostable organic matter.','Store scraps in a covered container until collection.','apple core,orange peel,fruit,melon,rind'],
  ['eggshells','Eggshells','Wet Waste','Add to home compost or organic waste collection','Eggshells break down slowly but can be composted.','Crush shells to help them break down.','egg shell,eggs'],
  ['coffee-grounds','Coffee grounds and tea leaves','Wet Waste','Compost or place in organic waste collection','Used grounds and loose tea leaves are compostable.','Compost paper filters too if they are uncoated.','coffee,tea,grounds,filter'],
  ['cooked-food','Leftover cooked food','Wet Waste','Use food-waste collection or compost only if your local program accepts cooked food','Food scraps can be composted, but accepted materials vary by program.','Plan portions and store leftovers safely to prevent waste.','leftovers,rice,bread,pasta,food'],
  ['yard-waste','Leaves and garden trimmings','Wet Waste','Compost or use your municipal yard-waste collection','Garden trimmings can become compost or mulch.','Leave healthy grass clippings as mulch where appropriate.','leaves,grass,branches,garden,plant'],
  ['newspaper','Newspaper','Recyclable','Keep dry and place in paper recycling','Newsprint fibers can be recovered through paper recycling.','Reuse as packing material first.','newsprint,magazine,paper'],
  ['office-paper','Office paper','Recyclable','Place clean, dry paper in paper recycling','Uncoated office paper is commonly recyclable.','Print only when needed and use both sides.','printer paper,notebook paper,sheets,documents'],
  ['paperboard-carton','Paperboard carton','Recyclable','Empty and follow local carton recycling instructions','Cartons may need separate processing depending on local facilities.','Choose packaging with clear local recycling routes.','cereal box,tissue box,carton'],
  ['plastic-container','Plastic food container','Recyclable','Empty and rinse; recycle only if the resin and local program accept it','Plastic types and acceptance rules vary by location.','Reuse sturdy containers where food-safe.','takeout tub,yogurt pot,food tub,plastic tub'],
  ['plastic-bag','Plastic bags and film','Dry Waste','Return clean, dry film to a store collection point where available; otherwise follow local dry-waste rules','Thin films can tangle sorting equipment and are not accepted in many curbside bins.','Carry reusable shopping bags.','shopping bag,carrier bag,cling film,wrap,plastic film'],
  ['steel-can','Steel or tin can','Recyclable','Empty, rinse, and place in metal recycling if accepted locally','Steel packaging can be recovered and recycled.','Remove food residue with a quick rinse.','food can,tin can,metal tin'],
  ['aluminum-foil','Aluminum foil','Recyclable','Clean and scrunch into a ball if your local metal recycler accepts foil','Clean aluminum foil can be recyclable in some programs.','Reuse clean foil where practical.','foil tray,aluminium foil'],
  ['textile-shoes','Shoes','Donate / Reuse','Donate wearable pairs or use a textile/shoe collection service','Wearable shoes can be reused; specialist programs may recover worn pairs.','Repair soles or donate pairs that are still usable.','sneakers,trainers,footwear'],
  ['furniture','Furniture','Donate / Reuse','Offer usable furniture for reuse or donation; use municipal bulky-waste collection for damaged items','Reuse delays disposal and preserves materials.','Check local donation rules before arranging pickup.','chair,table,sofa,desk,wardrobe'],
  ['toy','Toys','Donate / Reuse','Donate clean, complete toys; separate batteries or electronics for authorized collection','Usable toys can serve another household; electronic parts need specialist handling.','Choose durable toys and pass them along when outgrown.','doll,board game,stuffed animal'],
  ['book','Books','Donate / Reuse','Donate or share usable books; recycle damaged paper books where accepted','Books can be reused many times before recycling.','Use a library or book exchange.','textbook,novel,reading'],
  ['electronics','Small electronics','E-Waste','Use an authorized e-waste collection center or retailer take-back program','Electronic devices contain materials that need controlled recovery.','Repair or donate working devices after removing personal data.','keyboard,mouse,headphones,tablet,monitor,printer,router'],
  ['tv','Television','E-Waste','Arrange collection through an authorized e-waste service or retailer take-back program','TVs may contain circuit boards and display components requiring specialist treatment.','Donate a working TV after resetting personal settings.','television,screen,smart tv'],
  ['light-bulb','Fluorescent lamp or CFL','Hazardous Disposal','Keep intact and use an authorized lamp or household hazardous-waste collection service','Some lamps contain mercury and should not go in ordinary household waste.','Switch to long-life LEDs where suitable.','cfl,fluorescent,tube light,bulb'],
  ['led-bulb','LED light bulb','E-Waste','Use an authorized electronics or lamp collection service if available; protect it from breakage','LED bulbs contain electronic parts and are handled differently from ordinary glass.','Choose efficient long-life lighting.','led lamp,led light'],
  ['paint','Paint, solvents, and varnish','Hazardous Disposal','Keep in original labeled container and contact an authorized household hazardous-waste service','Liquid chemicals can harm people and the environment if poured into drains or ordinary bins.','Buy only the amount needed and store it safely.','solvent,thinner,varnish,paint thinner'],
  ['cleaners','Chemical cleaners','Hazardous Disposal','Follow the product label and contact an authorized hazardous-waste service for unwanted chemicals; never mix products','Cleaning chemicals can react with each other and contaminate water.','Use products as directed and keep them in original containers.','bleach,ammonia,drain cleaner,detergent,chemical'],
  ['pesticide','Pesticides and garden chemicals','Hazardous Disposal','Keep labeled and sealed; take to an authorized household hazardous-waste collection service','Pesticide residues can be harmful to people, wildlife, and water.','Use only the amount stated on the label.','herbicide,insecticide,weed killer,fertilizer'],
  ['motor-oil','Motor oil and automotive fluids','Hazardous Disposal','Take sealed containers to an authorized oil or automotive-fluid collection service; never pour into drains or soil','Used oil and vehicle fluids can pollute large amounts of water.','Use a service center that collects used fluids.','engine oil,antifreeze,brake fluid,transmission fluid'],
  ['medical-sharps','Needles and sharps','Hazardous Disposal','Place in an approved sharps container and use an authorized pharmacy or medical-waste collection service','Loose sharps can injure waste handlers and spread infection.','Ask a pharmacy or health provider for a proper sharps container.','syringe,needle,lancet'],
  ['medicine','Expired medicine','Hazardous Disposal','Use a pharmacy or authorized medicine take-back program; follow local instructions','Medicines should not be flushed or placed loose in household waste unless local guidance says so.','Return unused medicine promptly and keep it away from children.','pills,tablets,prescription,drug'],
  ['aerosol','Aerosol can','Hazardous Disposal','Follow local instructions; take non-empty or pressurized cans to an authorized hazardous-waste service','Pressurized containers can be dangerous if punctured or heated.','Use contents as directed and do not pierce the can.','spray can,paint aerosol,pressurized can'],
  ['propane','Gas cylinder or fuel canister','Hazardous Disposal','Contact the supplier or an authorized cylinder/fuel collection service; do not put in household bins','Pressurized or fuel containers can explode or ignite if mishandled.','Return refillable cylinders through the supplier.','propane,lpg,gas bottle,camping canister'],
  ['cooking-oil','Used cooking oil','Hazardous Disposal','Cool, seal in a container, and use an authorized cooking-oil collection service where available','Oil can block drains and harm waterways.','Reuse safe cooking oil only as recommended; never pour it down a sink.','frying oil,grease,kitchen oil'],
  ['wood','Clean untreated wood','Dry Waste','Reuse or take to a local wood recovery facility; follow municipal rules','Untreated wood can often be reused or recovered.','Use offcuts for small repairs or projects.','timber,lumber,wood scraps'],
  ['ceramics','Ceramics and mirrors','Dry Waste','Wrap safely and follow local residual-waste guidance; do not place in glass bottle recycling','Ceramics and mirrors melt differently from container glass and can contaminate it.','Donate intact household items for reuse.','mug,plate,mirror,china,porcelain'],
  ['polystyrene','Foam packaging','Dry Waste','Check for a local foam drop-off program; otherwise follow residual dry-waste guidance','Foam is lightweight and often not accepted in curbside recycling.','Reuse clean packing foam or choose minimal packaging.','styrofoam,thermocol,foam cup,eps'],
  ['mattress','Mattress','Donate / Reuse','Donate if clean and usable, or arrange municipal bulky-item or authorized mattress collection','Specialist services may recover metal and textile materials.','Use a mattress protector to extend its life.','bed mattress,box spring'],
  ['car-tire','Tires','Hazardous Disposal','Return to a tire retailer or authorized tire-recovery service','Tires require specialist recovery and can create fire and pest risks when dumped.','Maintain tire pressure to extend tire life.','tyre,car tire,wheel tire'],
  ['car-battery','Vehicle battery','Hazardous Disposal','Return to an automotive retailer or authorized battery collection service','Vehicle batteries contain corrosive electrolyte and recoverable lead or other materials.','Use a qualified service for removal and replacement.','automotive battery,lead acid,car battery'],
  ['food-container','Greasy pizza box','Wet Waste','Compost the greasy portion if your local program accepts it; otherwise follow residual-waste guidance','Grease and food residue can reduce paper recycling quality.','Remove clean cardboard sections for recycling if local rules allow.','pizza box,greasy cardboard'],
  ['reusable-container','Reusable household items','Donate / Reuse','Offer clean, usable items for reuse or donation','Keeping functional goods in use avoids new material demand.','Repair before replacing when practical.','pan,pot,container,household goods'],
  ['toothbrush','Toothbrush','Dry Waste','Follow local residual-waste rules; use a dedicated take-back program if available','Mixed-material toothbrushes are rarely accepted in ordinary recycling.','Choose a durable handle or a verified take-back option.','tooth brush,razor'],
  ['pet-waste','Pet waste and litter','Dry Waste','Bag and dispose according to local sanitation rules; do not add to food compost','Pet waste may contain pathogens and is not suitable for ordinary home food compost.','Use the local pet-waste collection guidance.','cat litter,dog waste,poop,animal litter'],
];

export const WASTE_ITEMS = records.map(([id, name, category, recommendedAction, explanation, ecoTip, aliases]) => ({
  id, name, category, recommendedAction, explanation, ecoTip,
  keywords: aliases.split(',').map((word) => word.trim())
}));

const normalize = (value) => value.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const descriptiveTerms = new Set(['a', 'an', 'the', 'with', 'old', 'broken', 'damaged', 'rusty', 'used', 'expired']);
export function searchWasteItems(query) {
  const q = normalize(query);
  if (!q) return WASTE_ITEMS;
  const terms = q.split(/\s+/);
  const itemTerms = terms.filter((term) => !descriptiveTerms.has(term) || (term === 'broken' && terms.includes('glass')));
  return WASTE_ITEMS.filter((item) => {
    const fields = [item.name, item.category, ...item.keywords].map(normalize);
    return fields.some((field) => field.includes(q) || (itemTerms.length > 0 && itemTerms.every((term) => field.includes(term))));
  });
}

export function findWasteItem(query) {
  const q = normalize(query);
  if (!q) return null;
  const exact = WASTE_ITEMS.find((item) => [item.name, ...item.keywords].some((field) => normalize(field) === q));
  if (exact) return exact;
  const coreQuery = q.split(/\s+/).filter((term) => !descriptiveTerms.has(term)).join(' ');
  if (coreQuery && coreQuery !== q) {
    const withoutDescriptors = (field) => normalize(field).split(/\s+/)
      .filter((term) => !descriptiveTerms.has(term)).join(' ');
    const exactNames = WASTE_ITEMS.filter((item) => withoutDescriptors(item.name) === coreQuery);
    if (exactNames.length === 1) return exactNames[0];
    const exactKeywords = WASTE_ITEMS.filter((item) => item.keywords.some((field) => withoutDescriptors(field) === coreQuery));
    if (exactKeywords.length === 1) return exactKeywords[0];
  }
  const queryTerms = q.split(/\s+/)
    .filter((term) => !descriptiveTerms.has(term) || (term === 'broken' && q.includes('glass')));
  const tokenMatches = WASTE_ITEMS.filter((item) => {
    const itemTerms = new Set([item.name, ...item.keywords].flatMap((field) => normalize(field).split(/\s+/)));
    return queryTerms.length > 0 && queryTerms.every((term) => itemTerms.has(term));
  });
  if (tokenMatches.length === 1) return tokenMatches[0];
  const matches = searchWasteItems(q);
  return matches.length === 1 ? matches[0] : null;
}

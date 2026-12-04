
import app from './app.js';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`EcoWise backend running on http://localhost:${PORT}`);
});

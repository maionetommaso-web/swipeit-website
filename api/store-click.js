// Fixed campaign labels only. The client never supplies an event name or a URL.
const articles = new Map([['food-delivery-italia-europa', 'food']]);
const placements = new Set(['testata', 'fine', 'piede']);

module.exports = async function storeClick(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end();
  }
  if (!['https://www.swipeit.it', 'https://swipeit.it'].includes(req.headers.origin)) {
    return res.status(403).end();
  }
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    return res.status(415).end();
  }
  const {article, placement} = req.body || {};
  const code = articles.get(article);
  if (!code || !placements.has(placement)) return res.status(400).end();

  const day = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Rome'}).format(new Date());
  // Match the blog_YYYYWW_content format used by the marketing counter.
  const thursday = new Date(day + 'T00:00:00Z');
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));
  const year = thursday.getUTCFullYear();
  const week = 1 + Math.floor((thursday - Date.UTC(year, 0, 1)) / 604800000);
  const event = {ct: `blog_${year}${String(week).padStart(2, '0')}_${code}-${placement}`, day};

  // One searchable log entry per accepted click, even without long-term storage.
  console.log('store_click', JSON.stringify(event));
  const {CLICK_COUNTER_URL, CLICK_COUNTER_TOKEN} = process.env;
  if (CLICK_COUNTER_URL?.startsWith('https://') && CLICK_COUNTER_TOKEN) {
    try {
      const result = await fetch(CLICK_COUNTER_URL, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(1500),
        headers: {Authorization: 'Bearer ' + CLICK_COUNTER_TOKEN, 'Content-Type': 'application/json'},
        body: JSON.stringify(event)
      });
      if (!result.ok) console.warn('counter_rejected');
    } catch {
      // Retrying after a timeout may count the same click twice.
      console.warn('counter_unavailable');
    }
  }
  return res.status(204).end();
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ Response: 'False', Error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.OMDB_API_KEY;

  if (!apiKey) {
    res.status(500).json({ Response: 'False', Error: 'OMDB_API_KEY is not configured on the server' });
    return;
  }

  const { s = '', type = 'movie', page = '1' } = req.query;

  if (!s) {
    res.status(400).json({ Response: 'False', Error: 'Missing search term' });
    return;
  }

  try {
    const omdbUrl = `https://www.omdbapi.com/?apikey=${apiKey}&s=${encodeURIComponent(s)}&type=${encodeURIComponent(type)}&page=${encodeURIComponent(page)}`;
    const response = await fetch(omdbUrl);
    const data = await response.json();

    res.status(response.ok ? 200 : 502).json(data);
  } catch (error) {
    res.status(500).json({
      Response: 'False',
      Error: error?.message || 'Failed to reach OMDb',
    });
  }
}

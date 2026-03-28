export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ Response: 'False', Error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.OMDB_API_KEY || process.env.VITE_OMDB_API_KEY;

  if (!apiKey) {
    res.status(500).json({
      Response: 'False',
      Error: 'OMDb API key is not configured on the server. Set OMDB_API_KEY in Vercel.',
    });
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

    if (!response.ok) {
      res.status(502).json({
        Response: 'False',
        Error: data?.Error || `OMDb upstream request failed with status ${response.status}`,
      });
      return;
    }

    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({
      Response: 'False',
      Error: error?.message || 'Failed to reach OMDb',
    });
  }
}

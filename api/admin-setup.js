module.exports = (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(409).json({
    ok: false,
    error: 'Team credentials are already configured on the server. Please sign in with your email and password.'
  });
};

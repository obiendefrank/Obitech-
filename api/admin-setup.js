module.exports = (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(400).json({
    ok: false,
    envConfigRequired: true,
    error: 'Add TEAM_PASSCODE in Vercel Project Settings -> Environment Variables and redeploy to set your Team Passcode.'
  });
};

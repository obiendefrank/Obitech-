module.exports = (req, res) => {
  res.status(200).json({
    certificates: [],
    newsItems: [],
    mediaResources: [],
    services: null,
    deletedServiceIds: []
  });
};

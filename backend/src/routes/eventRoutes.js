/** Routes: /api/events (every route requires a logged-in user). */
const { Router } = require('express');
const { requireAdmin } = require('../middleware/auth');

function createEventRouter({ eventService, authenticate }) {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (req, res) => {
    res.json(await eventService.listUpcomingEvents());
  });

  router.get('/search', async (req, res) => {
    res.json(await eventService.searchEvents(req.query));
  });

  router.post('/', requireAdmin, async (req, res) => {
    res.status(201).json(await eventService.createEvent(req.body));
  });

  router.put('/:id', requireAdmin, async (req, res) => {
    res.json(await eventService.updateEvent(req.params.id, req.body));
  });

  router.delete('/:id', requireAdmin, async (req, res) => {
    await eventService.deleteEvent(req.params.id);
    res.status(204).end();
  });

  return router;
}

module.exports = { createEventRouter };

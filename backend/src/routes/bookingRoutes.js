/** Routes: /api/bookings (every route requires a logged-in user). */
const { Router } = require('express');

function createBookingRouter({ bookingService, authenticate }) {
  const router = Router();
  router.use(authenticate);

  router.get('/me', async (req, res) => {
    res.json(await bookingService.listMyBookings(req.user.id));
  });

  router.post('/:id/cancel', async (req, res) => {
    res.json(await bookingService.cancelBooking(req.user.id, req.params.id));
  });

  return router;
}

module.exports = { createBookingRouter };

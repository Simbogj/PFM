const express = require('express');
const router = express.Router();
const {
  getNotifications,
  markAllAsRead,
  markAsRead,
  deleteNotification,
  clearReadNotifications,
} = require('../controllers/notifications.controller');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/', getNotifications);
router.put('/read-all', markAllAsRead);
router.put('/:id/read', markAsRead);
router.delete('/:id', deleteNotification);
router.delete('/', clearReadNotifications);

module.exports = router;

function notify(db, io, userSockets, { username, type, message, reference_id = null }) {
  db.query(
    'INSERT INTO notifications (username, type, message, reference_id) VALUES (?, ?, ?, ?)',
    [username, type, message, reference_id],
    (err, result) => {
      if (err) return console.error('Notification insert error:', err.message);

      const socketIds = userSockets.get(username);
      if (socketIds && socketIds.size > 0) {
        const payload = {
          id: result.insertId,
          type,
          message,
          reference_id,
          created_at: new Date().toISOString(),
        };
        socketIds.forEach(socketId => {
          io.to(socketId).emit('notification', payload);
        });
      }
    }
  );
}

module.exports = { notify };

const express = require('express');
const router = express.Router();
const multer = require('multer');
const { uploadToCloudinary } = require('../config/cloudinary');
const { Store } = require('../models/store');
const { protect } = require('../middleware/authMiddleware');

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// Get photos for group
router.get('/:groupId', protect, (req, res) => {
  const group = Store.getGroupById(req.params.groupId);
  if (!group) return res.status(404).json({ message: 'Group not found' });
  res.json({ success: true, count: (group.photos || []).length, photos: group.photos || [] });
});

// Upload roadside photo to Cloudinary
router.post('/:groupId/upload', protect, upload.single('photo'), async (req, res) => {
  try {
    const user = req.user;
    const { caption, location, altitude, imageUrl } = req.body;

    let photoUrl = '';
    let publicId = '';

    if (req.file) {
      const uploadRes = await uploadToCloudinary(req.file.buffer, {
        mimetype: req.file.mimetype,
        context: {
          rider: user.name,
          groupId: req.params.groupId,
        },
      });
      photoUrl = uploadRes.url;
      publicId = uploadRes.public_id;
    } else if (imageUrl) {
      photoUrl = imageUrl;
      publicId = `url_${Date.now()}`;
    } else {
      return res.status(400).json({ message: 'No photo file provided' });
    }

    const newPhoto = Store.addPhoto(req.params.groupId, {
      url: photoUrl,
      publicId,
      caption: caption || '',
      author: user.name,
      authorEmail: user.email,
      location: location || '',
      altitude: altitude || '',
    });

    res.status(201).json({
      success: true,
      message: 'Photo uploaded to Cloudinary successfully',
      photo: newPhoto,
    });
  } catch (error) {
    console.error('Photo upload error:', error);
    res.status(500).json({ message: error.message || 'Photo upload failed' });
  }
});

// Delete photo
router.delete('/:groupId/:photoId', protect, (req, res) => {
  try {
    const result = Store.deletePhoto(req.params.groupId, req.params.photoId, req.user.email);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Like photo
router.post('/:groupId/:photoId/like', protect, (req, res) => {
  const photo = Store.toggleLikePhoto(req.params.groupId, req.params.photoId, req.user.email);
  if (!photo) return res.status(404).json({ message: 'Photo not found' });
  res.json({ success: true, photo });
});

module.exports = router;

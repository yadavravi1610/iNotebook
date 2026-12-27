const express = require("express");
const router = express.Router();
const VerifyToken = require("../middleware/VerifyToken");
const { notesReadLimiter, notesWriteLimiter } = require("../middleware/RateLimiters");
const { body } = require("express-validator");
const {
  create_new_note,
  fetch_user_notes,
  update_specific_note,
  delete_specific_note
} = require("../controller/notecontroller");

const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 20000;

router.post(
  "/create-new-note",
  VerifyToken,
  notesWriteLimiter,
  [
    body("title")
      .isString()
      .withMessage("Invalid Title")
      .bail()
      .trim()
      .isLength({ min: 3 })
      .withMessage("Title must be at least 3 characters long")
      .isLength({ max: MAX_TITLE_LENGTH })
      .withMessage(`Title must be at most ${MAX_TITLE_LENGTH} characters long`),
    body("description")
      .isString()
      .withMessage("Invalid Description")
      .bail()
      .custom((value) => value.trim().length >= 3)
      .withMessage("Description must be at least 3 characters long")
      .isLength({ max: MAX_DESCRIPTION_LENGTH })
      .withMessage(`Description must be at most ${MAX_DESCRIPTION_LENGTH} characters long`),
  ],
  create_new_note,
);

router.get("/fetch-user-notes", VerifyToken, notesReadLimiter, fetch_user_notes);

router.put(
  "/update-specific-note",
  VerifyToken,
  notesWriteLimiter,
  [
    body("_id").isMongoId().withMessage("Invalid Note Id"),
    body("title")
      .isString()
      .withMessage("Invalid Title")
      .bail()
      .trim()
      .isLength({ min: 3 })
      .withMessage("Title must be at least 3 characters long")
      .isLength({ max: MAX_TITLE_LENGTH })
      .withMessage(`Title must be at most ${MAX_TITLE_LENGTH} characters long`),
    body("description")
      .isString()
      .withMessage("Invalid Description")
      .bail()
      .custom((value) => value.trim().length >= 3)
      .withMessage("Description must be at least 3 characters long")
      .isLength({ max: MAX_DESCRIPTION_LENGTH })
      .withMessage(`Description must be at most ${MAX_DESCRIPTION_LENGTH} characters long`),
  ],
  update_specific_note,
);

router.delete(
  "/delete-specific-note",
  VerifyToken,
  notesWriteLimiter,
  [body("_id").isMongoId().withMessage("Invalid Note Id")],
  delete_specific_note,
);

module.exports = router;

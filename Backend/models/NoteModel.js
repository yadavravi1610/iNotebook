const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema({
    user_id:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "iNotebook_user_details",
        required: true
    },
    title:{
        type: String,
        required: true
    },
    description:{
        type:String,
        required: true
    }
}, {timestamps: true});

// For listing the notes of a user, newest first
noteSchema.index({ user_id: 1, _id: -1 });

const NoteModel = mongoose.model("iNotebook_note_details", noteSchema);

module.exports = NoteModel
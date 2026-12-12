import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    // SHA-256 of the single-use reset token; the raw token only exists in the email.
    resetTokenHash: { type: String },
    resetTokenExpires: { type: Date },
    isAdmin: { type: Boolean, default: false, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.password;
        delete ret.resetTokenHash;
        delete ret.resetTokenExpires;
        return ret;
      },
    },
  }
);

const User = mongoose.model('User', userSchema);
export default User;

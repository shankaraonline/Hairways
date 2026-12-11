import mongoose from 'mongoose';

const advanceSchema = new mongoose.Schema(
  {
    month: { type: String, required: true },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    amount: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true }
);

advanceSchema.index({ month: 1, employee: 1 }, { unique: true });

export default mongoose.models.Advance || mongoose.model('Advance', advanceSchema);

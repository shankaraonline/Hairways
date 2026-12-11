import mongoose from 'mongoose';

const entrySchema = new mongoose.Schema(
  {
    date: { type: String, required: true, index: true },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    employeeName: { type: String, required: true },
    role: { type: String, required: true },
    customerName: { type: String, trim: true, default: '' },
    service: { type: String, trim: true, required: true },
    billAmount: { type: Number, required: true, min: 1 },
    incentiveType: {
      type: String,
      enum: ['flat', 'pct', 'none'],
      default: 'flat',
    },
    incentiveValue: { type: Number, default: 0 },
    incentiveAmount: { type: Number, required: true, min: 0, default: 0 },
    isMissedEntry: { type: Boolean, default: false },
    createdBy: { type: String, enum: ['front', 'admin'], default: 'front' },
  },
  { timestamps: true }
);

export default mongoose.models.Entry || mongoose.model('Entry', entrySchema);

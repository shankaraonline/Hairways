import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    role: { type: String, required: true, trim: true },
    joiningDate: { type: String, required: true },
    fixedSalary: { type: Number, required: true, min: 0, default: 0 },
    incentiveType: {
      type: String,
      enum: ['flat', 'pct'],
      default: 'flat',
    },
    incentiveValue: { type: Number, required: true, min: 0, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Employee || mongoose.model('Employee', employeeSchema);

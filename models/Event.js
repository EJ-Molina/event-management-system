const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required.'],
    trim: true,
    minlength: [3, 'Event title must be at least 3 characters.'],
    maxlength: [150, 'Event title cannot exceed 150 characters.'],
  },
  description: {
    type: String,
    required: [true, 'Event description is required.'],
    trim: true,
    minlength: [10, 'Description must be at least 10 characters.'],
  },
  category: {
    type: String,
    required: [true, 'Event category is required.'],
    trim: true,
    maxlength: [50, 'Category cannot exceed 50 characters.'],
  },
  coverImageUrl: {
    type: String,
    trim: true,
    maxlength: [2048, 'Image URL cannot exceed 2,048 characters.'],
    default: '',
  },
  venue: {
    type: String,
    required: [true, 'Venue is required.'],
    trim: true,
    maxlength: [200, 'Venue cannot exceed 200 characters.'],
  },
  startAt: {
    type: Date,
    required: [true, 'Start date and time is required.'],
  },
  endAt: {
    type: Date,
    required: [true, 'End date and time is required.'],
  },
  registrationDeadline: {
    type: Date,
    required: [true, 'Registration deadline is required.'],
  },
  capacity: {
    type: Number,
    required: [true, 'Participant capacity is required.'],
    min: [1, 'Capacity must be at least 1.'],
    validate: {
      validator(value) {
        return Number.isInteger(value);
      },
      message: 'Capacity must be a whole number.',
    },
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Event organizer is required.'],
  },
  isCancelled: {
    type: Boolean,
    default: false,
  },
  cancellationReason: {
    type: String,
    trim: true,
    maxlength: [500, 'Cancellation reason cannot exceed 500 characters.'],
    default: '',
  },
}, {
  timestamps: true,
});

eventSchema.pre('validate', function validateEventDates() {
  if (this.startAt && this.endAt && this.endAt <= this.startAt) {
    this.invalidate('endAt', 'End date and time must be later than start date and time.');
  }

  if (this.startAt && this.registrationDeadline && this.registrationDeadline > this.startAt) {
    this.invalidate('registrationDeadline', 'Registration deadline cannot be later than the event start time.');
  }

  if (this.isCancelled && !this.cancellationReason) {
    this.invalidate('cancellationReason', 'Cancellation reason is required when cancelling an event.');
  }

});

eventSchema.index({ startAt: 1 });
eventSchema.index({ category: 1, startAt: 1 });
eventSchema.index({ isCancelled: 1, startAt: 1 });

module.exports = mongoose.models.Event || mongoose.model('Event', eventSchema);

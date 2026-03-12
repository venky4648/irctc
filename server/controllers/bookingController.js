import { Booking } from "../models/bookings.js";
import Train from "../models/train.js";

// Generate PNR
const generatePNR = () => {
  return Math.floor(1000000000 + Math.random() * 9000000000).toString();
};

// Simulate payment
const simulatePayment = async (amount) => {
  const success = Math.random() < 0.8;

  return {
    status: success ? "completed" : "failed",
    paymentId: "PAY" + Date.now(),
  };
};

// Check Seat Availability
export const checkAvailabilityAndGetAmount = async (req, res) => {
  try {
    const { trainId, passengers, travelClass } = req.body;

    const train = await Train.findById(trainId);

    if (!train) {
      return res.status(404).json({ message: "Train not found" });
    }

    const classData = train.classes[travelClass];

    if (!classData) {
      return res.status(400).json({
        message: "Invalid travel class",
      });
    }

    if (classData.availableSeats < passengers.length) {
      return res.status(400).json({
        message: "Not enough seats available",
        available: classData.availableSeats,
        requested: passengers.length,
      });
    }

    const totalAmount = passengers.length * classData.price;

    res.status(200).json({
      success: true,
      message: "Seats available. Proceed to payment.",
      totalAmount,
      travelClass,
      seatsRequested: passengers.length,
      seatsAvailable: classData.availableSeats,
      trainDetails: {
        trainId: train._id,
        trainName: train.trainName,
        trainNumber: train.trainNumber,
        pricePerSeat: classData.price,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Book Train
export const bookTrain = async (req, res) => {
  try {
    const { trainId, passengers, travelClass } = req.body;

    const train = await Train.findById(trainId);

    if (!train) {
      return res.status(404).json({ message: "Train not found" });
    }

    const classData = train.classes[travelClass];

    if (!classData) {
      return res.status(400).json({
        message: "Invalid travel class",
      });
    }

    if (classData.availableSeats < passengers.length) {
      return res.status(400).json({
        message: "Not enough seats available",
      });
    }

    const totalAmount = passengers.length * classData.price;

    const payment = await simulatePayment(totalAmount);

    if (payment.status === "failed") {
      return res.status(400).json({
        message: "Payment failed. Please try again.",
      });
    }

    const pnrNumber = generatePNR();

    const booking = await Booking.create({
      user: req.user._id,
      train: trainId,
      travelClass,
      pnrNumber,
      passengers,
      totalSeats: passengers.length,
      totalAmount,
      bookingStatus: "confirmed",
      paymentStatus: payment.status,
      paymentId: payment.paymentId,
    });

    classData.availableSeats -= passengers.length;
    await train.save();

    res.status(201).json({
      success: true,
      message: "Booking confirmed successfully!",
      bookingDetails: {
        pnrNumber,
        trainName: train.trainName,
        trainNumber: train.trainNumber,
        travelClass,
        passengers,
        totalSeats: passengers.length,
        totalAmount,
        bookingStatus: "confirmed",
      },
      payment: {
        paymentId: payment.paymentId,
        amount: totalAmount,
        status: payment.status,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Cancel Booking
export const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({
        message: "Not authorized to cancel this booking",
      });
    }

    const train = await Train.findById(booking.train);

    if (!train) {
      return res.status(404).json({ message: "Train not found" });
    }

    train.classes[booking.travelClass].availableSeats += booking.totalSeats;

    await train.save();

    await booking.deleteOne();

    res.json({
      success: true,
      message: "Booking cancelled successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get User Bookings
export const getUserBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate(
        "train",
        "trainName trainNumber from to departureTime arrivalTime"
      );

    res.status(200).json({
      success: true,
      bookings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Booking by PNR
export const getBookingByPNR = async (req, res) => {
  try {
    const { pnr } = req.params;

    const booking = await Booking.findOne({ pnrNumber: pnr })
      .populate(
        "train",
        "trainName trainNumber from to departureTime arrivalTime"
      )
      .populate("user", "name email phone");

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found with this PNR number",
      });
    }

    res.status(200).json({
      success: true,
      bookingDetails: {
        pnrNumber: booking.pnrNumber,
        travelClass: booking.travelClass,
        passengerDetails: booking.passengers,
        totalSeats: booking.totalSeats,
        totalAmount: booking.totalAmount,
        bookingStatus: booking.bookingStatus,
        paymentStatus: booking.paymentStatus,
        bookingDate: booking.bookingDate,
        train: booking.train,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
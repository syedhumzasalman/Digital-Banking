import mongoose from "mongoose";

const counterSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
});

const CounterModel = mongoose.model("counter", counterSchema);

export default CounterModel;

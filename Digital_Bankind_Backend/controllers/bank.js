import BankModel from "../Models/bankSchema.js";
import { badRequest, isNonEmptyString } from "../Utilities/validation.js";

// SBP admin only. Banks are normally created by the seed script.
export const AddBankController = async (req, res) => {
    const { bankName, bankCode } = req.body || {};

    if (!isNonEmptyString(bankName) || !isNonEmptyString(bankCode)) {
        return badRequest(res, "Bank name and bank code are required");
    }

    if (await BankModel.exists({ bankCode: bankCode.trim().toUpperCase() })) {
        return res.status(409).json({ message: "A bank with this code already exists", status: false });
    }

    const data = await BankModel.create({ bankName, bankCode });

    res.status(201).json({ message: "Bank created!", status: true, data });
};

// Public: the signup form needs the bank list.
export const GetBankController = async (req, res) => {
    const data = await BankModel.find({}).sort({ bankName: 1 }).lean();

    res.status(200).json({ message: "bank fetch", status: true, data });
};

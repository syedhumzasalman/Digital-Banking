import express from "express"
import { AddBankController, GetBankController } from "../controllers/bank.js"
import { adminOnly } from "../Middleware/auth.js"

const bankRoute = express.Router()

bankRoute.post("/create", adminOnly, AddBankController)
bankRoute.get("/", GetBankController)
bankRoute.post("/getBanks", GetBankController) // kept for the existing frontend call

export default bankRoute

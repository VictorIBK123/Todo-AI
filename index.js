import express from 'express'
import multer from 'multer';
import fs from 'fs';
import path from 'path'
import cors from 'cors'
import { createPartFromUri, createUserContent, GoogleGenAI, } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();
const ai = new GoogleGenAI({apiKey:process.env.GEMINI_API});
const server = express();
const PORT = process.env.PORT || 3000;

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join('uploads');
    if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });
server.use(cors());
server.use((err, req, res, next) => {
  console.error(err.stack);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
  });
});

server.post('/transcribe', upload.single('audio'), async (req, res) => {
    try {
        const myfile = await ai.files.upload({
            file: req.file.path,
            config: { mimeType: "audio/ogg" },
        });

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-lite",
            contents: createUserContent([
            createPartFromUri(myfile.uri, myfile.mimeType),
            req.body.prompt || "Transcribe the audio file to text.",
            ]),
        });
        res.send({output: response.text});
        console.log(response.text);
    } catch (error) {
        console.error(error);
        res.send('error')
    }
    
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});
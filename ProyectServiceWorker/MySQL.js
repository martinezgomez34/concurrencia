import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";
import multer from "multer";
import path from "path";
import { fileURLToPath } from 'url';
import fs from 'fs';

const app = express();
const PORT = 3000;

// Obtener __dirname en ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Conexión MySQL
const db = await mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Hacker20#",    
  database: "photo_gallery"
});

app.use(cors());
app.use(express.json());

// Crear carpeta uploads si no existe (FUERA del callback)
const uploadFolder = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder, { recursive: true });
  console.log('📁 Carpeta uploads creada:', uploadFolder);
}

app.use('/uploads', express.static(uploadFolder));

// Configuración de Multer - CORREGIDO
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // ✅ CORRECCIÓN: No necesita await aquí, ya se creó arriba
    cb(null, uploadFolder);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ storage });

// Obtener todas las fotos
app.get("/photos", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM photos ORDER BY id DESC");
    console.log('📸 Fotos encontradas en BD:', rows.length);
    
    // Asegurar que las URLs sean absolutas
    const photosWithFullUrl = rows.map(photo => ({
      ...photo,
      image_url: `http://localhost:3000${photo.image_url}`
    }));
    
    res.json(photosWithFullUrl);
  } catch (err) {
    console.error('❌ Error al obtener fotos:', err);
    res.status(500).json({ error: "Error al obtener fotos" });
  }
});

// Subir foto
app.post("/photos", upload.single('file'), async (req, res) => {
  try {
    const { title, id } = req.body;
    const file = req.file;

    console.log('📤 Recibiendo foto:', { title, id, file: file?.originalname });

    if (!title || !file) {
      return res.status(400).json({ error: "Datos incompletos" });
    }

    const imageUrl = `/uploads/${file.filename}`;

    const [result] = await db.query(
      "INSERT INTO photos (title, image_url) VALUES (?, ?)",
      [title, imageUrl]
    );

    console.log('✅ Foto guardada en BD con ID:', result.insertId);

    res.status(201).json({ 
      message: "Foto guardada correctamente", 
      id: result.insertId, 
      image_url: `http://localhost:3000${imageUrl}`,
      date_uploaded: new Date().toISOString()
    });
  } catch (err) {
    console.error('❌ Error al guardar foto:', err);
    res.status(500).json({ error: "Error al guardar la foto" });
  }
});

// Eliminar foto
app.delete("/photos/:id", async (req, res) => {
  const { id } = req.params;
  try {
    console.log('🗑️ Eliminando foto ID:', id);
    
    // Primero obtener información de la foto para eliminar el archivo
    const [photoRows] = await db.query("SELECT image_url FROM photos WHERE id = ?", [id]);
    
    if (photoRows.length > 0) {
      const imagePath = path.join(__dirname, photoRows[0].image_url);
      
      // Eliminar archivo físico si existe
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        console.log('📄 Archivo eliminado:', imagePath);
      }
    }

    const [result] = await db.query("DELETE FROM photos WHERE id = ?", [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Foto no encontrada" });
    }
    
    res.json({ message: "Foto eliminada correctamente" });
  } catch (err) {
    console.error('❌ Error al eliminar foto:', err);
    res.status(500).json({ error: "Error al eliminar la foto" });
  }
});

// Ruta de salud del servidor
app.get("/health", (req, res) => {
  res.json({ 
    status: "OK", 
    message: "Servidor funcionando correctamente",
    uploadsFolder: uploadFolder,
    exists: fs.existsSync(uploadFolder)
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📁 Carpeta uploads: ${uploadFolder}`);
  console.log(`✅ Health check: http://localhost:${PORT}/health`);
});
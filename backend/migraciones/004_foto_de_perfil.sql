-- Foto de perfil opcional de cada persona (subida desde "Mi cuenta").
-- Guarda la direccion de la imagen en backend/uploads ("/uploads/abc.jpg"); NULL = sin foto.
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS foto TEXT;

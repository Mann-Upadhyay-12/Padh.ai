import io
import pypdf
from fastapi import UploadFile, HTTPException

class IngestionService:
    async def extract_text(self, file: UploadFile) -> str:
\
\
\
\
\
           
        content_type = file.content_type
        
                                          
        file_bytes = await file.read()
        
                                 
        extracted_text = ""
        
        try:
            if content_type == "application/pdf":
                reader = pypdf.PdfReader(io.BytesIO(file_bytes))
                for page in reader.pages:
                    extracted_text += page.extract_text() + "\n\n"
            elif content_type in ["text/plain", "text/markdown", "text/csv"]:
                extracted_text = file_bytes.decode("utf-8")
            else:
                                                                                          
                try:
                    extracted_text = file_bytes.decode("utf-8")
                except UnicodeDecodeError:
                    raise HTTPException(status_code=400, detail=f"Unsupported file type: {content_type}")
            
                                                                                           
                                                                        
            max_chars = 100000
            if len(extracted_text) > max_chars:
                extracted_text = extracted_text[:max_chars] + "\n...(Text truncated due to size limits)"
                
            return extracted_text.strip()
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to extract document context: {str(e)}")

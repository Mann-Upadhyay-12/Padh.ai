import io
import pypdf
from fastapi import UploadFile, HTTPException

class IngestionService:
    async def extract_text(self, file: UploadFile) -> str:
        """
        Extracts content from uploaded documents.
        Supports:
        - PDF application/pdf
        - Text text/plain, text/markdown
        """
        content_type = file.content_type
        
        # Read file completely into memory
        file_bytes = await file.read()
        
        # Helper string reference
        extracted_text = ""
        
        try:
            if content_type == "application/pdf":
                reader = pypdf.PdfReader(io.BytesIO(file_bytes))
                for page in reader.pages:
                    extracted_text += page.extract_text() + "\n\n"
            elif content_type in ["text/plain", "text/markdown", "text/csv"]:
                extracted_text = file_bytes.decode("utf-8")
            else:
                # Attempt to decode as generic text for other unknown types if it succeeds
                try:
                    extracted_text = file_bytes.decode("utf-8")
                except UnicodeDecodeError:
                    raise HTTPException(status_code=400, detail=f"Unsupported file type: {content_type}")
            
            # Simple length limit to prevent insane context windows without proper chunking
            # MVP: Allow up to 100k chars for raw text context mappings.
            max_chars = 100000
            if len(extracted_text) > max_chars:
                extracted_text = extracted_text[:max_chars] + "\n...(Text truncated due to size limits)"
                
            return extracted_text.strip()
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to extract document context: {str(e)}")

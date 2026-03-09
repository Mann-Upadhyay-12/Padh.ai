import chardet
import logging
from typing import Dict

logger = logging.getLogger(__name__)

class TXTParser:
    """Parse plain text documents"""
    
    @staticmethod
    def detect_encoding(file_path: str) -> str:
        """Detect file encoding"""
        with open(file_path, 'rb') as file:
            raw_data = file.read()
            result = chardet.detect(raw_data)
            return result['encoding']
    
    @staticmethod
    def parse(file_path: str) -> Dict:
        """Extract text from TXT file"""
        try:
            # Detect encoding
            encoding = TXTParser.detect_encoding(file_path)
            
            # Read file
            with open(file_path, 'r', encoding=encoding) as file:
                content = file.read()
            
            return {
                'success': True,
                'metadata': {
                    'encoding': encoding,
                    'lines': len(content.split('\n'))
                },
                'full_text': content
            }
        
        except Exception as e:
            logger.error(f"TXT parsing failed: {str(e)}")
            return {'success': False, 'error': str(e)}
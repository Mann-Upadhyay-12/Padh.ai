import re
import logging
from typing import List, Dict
import spacy
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

class SectionExtractor:
                                                                     
    
    def __init__(self):
                                                          
        pass
    
    def extract_sections(self, text: str, structured_content: List[Dict] = None) -> List[Dict]:
\
\
           
        if not structured_content:
            return self._extract_sections_text_only(text)
            
                                         
        if structured_content and 'title' in structured_content[0] and 'page' in structured_content[0]:
            sections = []
            for i, item in enumerate(structured_content, 1):
                sections.append({
                    'number': i,
                    'title': item.get('title') or f"Slide {i}",
                    'content': item.get('text', ''),
                    'level': 1,
                    'page': item.get('page', i),
                    'top': 0.0
                })
            return sections

        sections = []
        sizes = [line['size'] for line in structured_content]
        if not sizes:
            return self._extract_sections_text_only(text)
            
        import statistics
        median_size = statistics.median(sizes)
        
        current_section = {
            'number': 1,
            'title': 'Introduction',
            'content': [],
            'level': 0,
            'page': 1,
            'top': 0.0
        }
        
        section_number = 1
        
        for line in structured_content:
            text_line = line['text'].strip()
            if not text_line:
                continue
                
            is_heading = False
            level = 0
            
                                                                
            if line['size'] > median_size * 1.25:
                is_heading = True
                level = 1 if line['size'] > median_size * 1.6 else 2
            elif line['is_bold'] and line['size'] > median_size * 1.1:
                is_heading = True
                level = 2
            elif re.match(r'^\d+\.\d*\s+[A-Z]', text_line) and len(text_line) < 100:
                is_heading = True
                level = text_line.count('.') + 1
                
            if is_heading:
                                  
                if len(text_line) < 5 or len(text_line) > 150:
                    is_heading = False
                elif re.match(r'^\d+$', text_line):
                    is_heading = False
                elif re.match(r'^[A-Z\s\d]{1,10}$', text_line):
                    is_heading = False
                elif text_line.lower() in ['table of contents', 'contents', 'index', 'preface', 'appendix']:
                    is_heading = True
                elif len(text_line.split()) > 12:
                    is_heading = False
                if re.match(r'^page \d+$', text_line, re.IGNORECASE):
                    is_heading = False

            if is_heading:
                                                                
                if current_section['content']:
                    current_section['content'] = '\n'.join(current_section['content'])
                    sections.append(current_section)
                
                section_number += 1
                current_section = {
                    'number': section_number,
                    'title': text_line,
                    'content': [],
                    'level': level,
                    'page': line['page'],
                    'top': line['top']
                }
            else:
                current_section['content'].append(text_line)
        
                               
        if current_section['content']:
            if isinstance(current_section['content'], list):
                current_section['content'] = '\n'.join(current_section['content'])
            sections.append(current_section)
            
        logger.info(f"Extracted {len(sections)} sections with positional data")
        return sections

    def _extract_sections_text_only(self, text: str) -> List[Dict]:
                                                         
        sections = []
        lines = text.split('\n')
        current_section = {'number': 1, 'title': 'Introduction', 'content': [], 'level': 0}
        section_number = 1
        
        for line in lines:
            line = line.strip()
            if not line: continue
            heading_info = self._is_heading(line)
            if heading_info['is_heading']:
                if current_section['content']:
                    current_section['content'] = '\n'.join(current_section['content'])
                    sections.append(current_section)
                section_number += 1
                current_section = {'number': section_number, 'title': line, 'content': [], 'level': heading_info['level']}
            else:
                current_section['content'].append(line)
        
        if current_section['content']:
            current_section['content'] = '\n'.join(current_section['content'])
            sections.append(current_section)
        return sections
    
    def _is_heading(self, line: str) -> Dict:
                                         
        
                                                                               
        if len(line) < 10:
            return {'is_heading': False, 'level': 0}
            
                                                                                          
        if re.match(r'^\d+\s+(CHAPTER|SECTION|PART|PAGE)', line, re.IGNORECASE):
            return {'is_heading': False, 'level': 0}

                                                                                         
        if (line.endswith('.') or line.endswith('"') or line.endswith('\u201d')) and len(line.split()) > 5:
            return {'is_heading': False, 'level': 0}

                                                                 
                                                                                        
        numbered_pattern = r'^(\d+\.)+\s+'
        if re.match(numbered_pattern, line):
            if not (line.endswith('.') and len(line.split()) > 4):
                level = line.count('.')
                return {'is_heading': True, 'level': level}
        
                                                              
        if line.isupper() and len(line.split()) >= 4:
                                                                                        
            if not re.search(r'[()\-<>]', line):
                return {'is_heading': True, 'level': 1}
        
                                                                                                
        if len(line) < 80 and not line.endswith(('.', '!', '?', ',', ':', ';')):
            if line.istitle() and len(line.split()) >= 2:
                                                                           
                if len(line.split()) < 8:
                    return {'is_heading': True, 'level': 2}
        
                                                                                     
        heading_keywords = ['Chapter ', 'Section ', 'Part ', 'Unit ', 'Lesson ']
        if any(line.startswith(kw) for kw in heading_keywords):
            if len(line.split()) < 10:
                return {'is_heading': True, 'level': 1}
        
        return {'is_heading': False, 'level': 0}
    
    def calculate_reading_time(self, text: str) -> int:
                                                                            
        word_count = len(text.split())
        return max(1, round(word_count / 250))
import React, { useState, useEffect, useRef } from 'react';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';
import { saveAs } from 'file-saver';
import axios from 'axios';
import { useDispatch } from "react-redux";
import { retrieve, create } from "src/redux/actions/publikasi_csw";
import swal from "sweetalert";

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  Tab,
  Tabs,
  TextField,
  Typography,
  Tooltip,
  CircularProgress,
  Input,
  Stack,
  Paper,
  InputAdornment,
  IconButton,
  Divider,
  AppBar,
  Toolbar
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ClearAllIcon from '@mui/icons-material/ClearAll';
import SaveAltIcon from '@mui/icons-material/SaveAlt';
import PublishIcon from '@mui/icons-material/Publish';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { blue } from "@mui/material/colors";

// Custom FormField component to handle field display
const FormField = ({ field, value, onChange, highlight }) => {
  const fieldRef = useRef(null);
  
  useEffect(() => {
    if (highlight && fieldRef.current) {
      fieldRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlight]);

  return (
    <Box 
      sx={{ 
        width: '100%', 
        mb: 2,
        backgroundColor: highlight ? 'rgba(255, 215, 0, 0.2)' : 'transparent',
        transition: 'background-color 0.3s ease'
      }}
      ref={fieldRef}
    >
      <TextField
        fullWidth
        label={field.label}
        value={value || ''}
        onChange={(e) => onChange(e, field.path)}
        variant="outlined"
        margin="normal"
        InputProps={{
          endAdornment: (
            <Tooltip 
              title={
                <Typography variant="body2" sx={{ whiteSpace: 'normal', wordBreak: 'break-all' }}>
                  {field.path}
                </Typography>
              }
            >
              <InfoOutlinedIcon color="action" fontSize="small" sx={{ ml: 1, cursor: 'pointer' }} />
            </Tooltip>
          ),
        }}
      />
    </Box>
  );
};

// Tab Panel Component
function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`metadata-tabpanel-${index}`}
      aria-labelledby={`metadata-tab-${index}`}
      {...other}
      style={{ height: '100%', overflow: index === 1 ? 'hidden' : 'auto' }}
    >
      {value === index && (
        <Box sx={{ p: 3, height: '100%' }}>
          {children}
        </Box>
      )}
    </div>
  );
}

function a11yProps(index) {
  return {
    id: `metadata-tab-${index}`,
    'aria-controls': `metadata-tabpanel-${index}`,
  };
}

// New Field Dialog Component
const AddFieldDialog = ({ open, onClose, onAdd }) => {
  const [fieldPath, setFieldPath] = useState('');
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldValue, setFieldValue] = useState('');

  const handleAdd = () => {
    if (!fieldPath || !fieldLabel) return;
    onAdd({
      path: fieldPath,
      label: fieldLabel,
      value: fieldValue || '',
      type: 'string'
    });
    // Reset fields after adding
    setFieldPath('');
    setFieldLabel('');
    setFieldValue('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="add-field-dialog-title">
      <DialogTitle id="add-field-dialog-title">Add New Field</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Enter the details for the new metadata field.
        </DialogContentText>
        <TextField
          autoFocus
          margin="dense"
          label="Field Path"
          helperText="e.g., 'metadata.title' or 'gmd:MD_Metadata.gmd:identificationInfo'"
          fullWidth
          variant="outlined"
          value={fieldPath}
          onChange={(e) => setFieldPath(e.target.value)}
        />
        <TextField
          margin="dense"
          label="Field Label"
          helperText="Human-readable name for this field"
          fullWidth
          variant="outlined"
          value={fieldLabel}
          onChange={(e) => setFieldLabel(e.target.value)}
        />
        <TextField
          margin="dense"
          label="Initial Value (optional)"
          fullWidth
          variant="outlined"
          value={fieldValue}
          onChange={(e) => setFieldValue(e.target.value)}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Batal</Button>
        <Button 
          onClick={handleAdd} 
          variant="contained" 
          color="primary"
          disabled={!fieldPath || !fieldLabel}
        >
          Add Field
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// Publish Dialog Component
const PublishDialog = ({ open, onClose, onPublish, uuid, isPublishing }) => {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="publish-dialog-title">
      <DialogTitle id="publish-dialog-title">Publikasi Metadata</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Apakah Anda yakin ingin mempublikasikan metadata ini? Metadata yang dipublikasikan akan tersedia melalui layanan CSW.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isPublishing}>Batal</Button>
        <Button 
          onClick={() => onPublish(uuid)} 
          variant="contained" 
          color="primary"
          disabled={isPublishing}
        >
          {isPublishing ? (
            <CircularProgress
              size={24}
              sx={{
                color: blue[500],
                position: "absolute",
                top: "50%",
                left: "40%",
                marginTop: "-12px",
                marginLeft: "-12px",
              }}
            />
          ) : (
            "Publikasi"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const buildTreeFromFormStructure = (formStructure) => {
  const root = [];

  formStructure.forEach(field => {
    const parts = field.path.split('.');
    let current = root;

    parts.forEach((part, index) => {
      let node = current.find(n => n.key === part);
      if (!node) {
        node = {
          key: part,
          label: part,
          children: [],
          path: parts.slice(0, index + 1).join('.')
        };
        current.push(node);
      }

      if (index === parts.length - 1) {
        node.label = field.label || part;
      }

      current = node.children;
    });
  });

  return root;
};

const TreeNode = ({ node, onClick, level = 0, expandedKeys, setExpandedKeys }) => {
  const hasChildren = node.children?.length > 0;
  const isExpanded = expandedKeys[node.path] ?? true;

  const toggle = () => {
    if (hasChildren) {
      setExpandedKeys(prev => ({
        ...prev,
        [node.path]: !isExpanded
      }));
    }
    onClick(node);
  };

  return (
    <Box sx={{ pl: level * 2 }}>
      <Box 
        onClick={toggle}
        sx={{
          cursor: 'pointer',
          color: 'primary.main',
          fontWeight: 'medium',
          display: 'flex',
          alignItems: 'center',
          py: 0.5,
          '&:hover': { textDecoration: 'underline' }
        }}
      >
        {hasChildren && (
          <Box sx={{ mr: 1 }}>
            {isExpanded ? '▼' : '▶'}
          </Box>
        )}
        {node.label}
      </Box>
      {hasChildren && isExpanded && (
        <Box>
          {node.children.map((child, index) => (
            <TreeNode 
              key={index} 
              node={child} 
              onClick={onClick} 
              level={level + 1}
              expandedKeys={expandedKeys}
              setExpandedKeys={setExpandedKeys}
            />
          ))}
        </Box>
      )}
    </Box>
  );
};

const CustomTreeView = ({ treeData, onItemClick, width, onDrag, expandedKeys, setExpandedKeys }) => (
  <Box sx={{ 
    width, 
    height: '100%', 
    borderRight: '1px solid #ccc', 
    p: 2, 
    overflowY: 'auto', 
    position: 'relative',
    userSelect: 'none'
  }}>
    <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
      <Button size="small" variant="outlined" onClick={() => {
        const all = {};
        const fillAll = (nodes) => {
          nodes.forEach(n => {
            all[n.path] = true;
            if (n.children) fillAll(n.children);
          });
        };
        fillAll(treeData);
        setExpandedKeys(all);
      }}>
        Expand All
      </Button>
      <Button size="small" variant="outlined" onClick={() => {
        const none = {};
        const fillNone = (nodes) => {
          nodes.forEach(n => {
            none[n.path] = false;
            if (n.children) fillNone(n.children);
          });
        };
        fillNone(treeData);
        setExpandedKeys(none);
      }}>
        Collapse All
      </Button>
    </Stack>

    {treeData.map((node, index) => (
      <TreeNode 
        key={index} 
        node={node} 
        onClick={onItemClick} 
        expandedKeys={expandedKeys}
        setExpandedKeys={setExpandedKeys}
      />
    ))}

    {/* Drag handle */}
    <Box
      onMouseDown={onDrag}
      sx={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '5px',
        height: '100%',
        cursor: 'col-resize',
        zIndex: 10,
        backgroundColor: 'transparent',
        '&:hover': {
          backgroundColor: 'rgba(0,0,0,0.1)'
        }
      }}
    />
  </Box>
);


function CSWMetadataEditorDialog({ open, onClose, metadataUrl, dataUuid }) {
  const [xmlData, setXmlData] = useState(null);
  const [formData, setFormData] = useState({});
  const [formStructure, setFormStructure] = useState([]);
  const [activeTab, setActiveTab] = useState(0);
  const [rawXml, setRawXml] = useState('');
  const [addFieldDialogOpen, setAddFieldDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [metadataFile, setMetadataFile] = useState(null);
  
  // Publish related state
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const dispatch = useDispatch();
  
  // Search functionality - separate for form and XML
  const [formSearchQuery, setFormSearchQuery] = useState('');
  const [xmlSearchQuery, setXmlSearchQuery] = useState('');
  const [formSearchResults, setFormSearchResults] = useState([]);
  const [xmlSearchResults, setXmlSearchResults] = useState([]);
  const [formResultIndex, setFormResultIndex] = useState(-1);
  const [xmlResultIndex, setXmlResultIndex] = useState(-1);
  const [highlightedFieldPath, setHighlightedFieldPath] = useState(null);

  const [treeWidth, setTreeWidth] = useState(300);
  const minTreeWidth = 200;
  const maxTreeWidth = 600;

  // collapse dan expand tree
  const [expandedKeys, setExpandedKeys] = useState({});
  // validasi file xml
  const [fileErrors, setFileErrors] = useState({ metadata: "" });


  const handleMouseDown = (e) => {
    const startX = e.clientX;
    const startWidth = treeWidth;

    const handleMouseMove = (e) => {
      const newWidth = Math.min(Math.max(startWidth + (e.clientX - startX), minTreeWidth), maxTreeWidth);
      setTreeWidth(newWidth);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const validateFile = (file, type) => {
    setFileErrors(prev => ({ ...prev, [type]: "" }));
    if (!file) return true;
  
    let allowedTypes, maxSize, errorMessage;
  
    switch (type) {
      case 'metadata':
        allowedTypes = ['.xml'];
        maxSize = process.env.REACT_APP_MAX_METADATA_SIZE * 1024 * 1024;
        errorMessage = `Metadata harus berupa .xml dan maks ${process.env.REACT_APP_MAX_METADATA_SIZE} MB`;
        break;
      default:
        return false;
    }
  
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    if (!allowedTypes.includes(fileExtension)) {
      setFileErrors(prev => ({ ...prev, [type]: errorMessage }));
      return false;
    }
  
    if (file.size > maxSize) {
      setFileErrors(prev => ({ ...prev, [type]: errorMessage }));
      return false;
    }

    if (file.size === 0) {
      return { valid: false, message: "File metadata tidak boleh kosong." };
    }
  
    return { valid: true };
  };
  
  const xmlEditorRef = useRef(null);
  const dialogContentRef = useRef(null);
  
  useEffect(() => {
    if (open && metadataUrl) {
      fetchMetadata(metadataUrl);
    }
  }, [open, metadataUrl]);

  // Handle form search
  useEffect(() => {
    if (!formSearchQuery.trim()) {
      setFormSearchResults([]);
      setFormResultIndex(-1);
      setHighlightedFieldPath(null);
      return;
    }

    const results = [];
    const query = formSearchQuery.toLowerCase();

    // Search in form fields only
    formStructure.forEach(field => {
      const fieldValue = String(formData[field.path] || '');
      const fieldLabel = field.label || '';
      const fieldPath = field.path || '';
      
      if (fieldValue.toLowerCase().includes(query) || 
          fieldLabel.toLowerCase().includes(query) || 
          fieldPath.toLowerCase().includes(query)) {
        results.push({
          type: 'form',
          path: field.path,
          label: field.label
        });
      }
    });

    setFormSearchResults(results);
    
    // Reset current index when search results change
    setFormResultIndex(results.length > 0 ? 0 : -1);
    
    // Highlight the first result if it exists
    if (results.length > 0) {
      setHighlightedFieldPath(results[0].path);
    } else {
      setHighlightedFieldPath(null);
    }
  }, [formSearchQuery, formData, formStructure]);

  // Handle XML search
  useEffect(() => {
    if (!xmlSearchQuery.trim()) {
      setXmlSearchResults([]);
      setXmlResultIndex(-1);
      return;
    }

    const results = [];
    const query = xmlSearchQuery.toLowerCase();

    // Search in raw XML only
    if (rawXml) {
      const lines = rawXml.split('\n');
      lines.forEach((line, index) => {
        if (line.toLowerCase().includes(query)) {
          results.push({
            type: 'xml',
            lineNumber: index,
            content: line.trim()
          });
        }
      });
    }

    setXmlSearchResults(results);
    
    // Reset current index when search results change
    if (results.length > 0) {
      setXmlResultIndex(0);
      // Don't automatically highlight here
    } else {
      setXmlResultIndex(-1);
    }
  }, [xmlSearchQuery, rawXml]);

  const highlightXmlLine = (lineNumber) => {
    if (xmlEditorRef.current && activeTab === 1) {
      // Get the textarea element
      const textarea = xmlEditorRef.current.querySelector('textarea');
      if (!textarea) return;
      
      // Calculate position to scroll to
      const lines = rawXml.split('\n');
      let position = 0;
      
      for (let i = 0; i < lineNumber; i++) {
        position += lines[i].length + 1; // +1 for newline character
      }
      
      // Set selection range to highlight the line
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(position, position + lines[lineNumber].length);
        
        // Calculate line height and scroll to it
        const lineHeight = textarea.scrollHeight / lines.length;
        textarea.scrollTop = lineNumber * lineHeight - textarea.clientHeight / 2;
      }, 50);
    }
  };

  const navigateFormResults = (direction) => {
    if (formSearchResults.length === 0) return;
    
    let newIndex;
    if (direction === 'next') {
      newIndex = (formResultIndex + 1) % formSearchResults.length;
    } else {
      newIndex = (formResultIndex - 1 + formSearchResults.length) % formSearchResults.length;
    }
    
    setFormResultIndex(newIndex);
    const result = formSearchResults[newIndex];
    setHighlightedFieldPath(result.path);
  };

  const navigateXmlResults = (direction) => {
    if (xmlSearchResults.length === 0) return;
    
    let newIndex;
    if (direction === 'next') {
      newIndex = (xmlResultIndex + 1) % xmlSearchResults.length;
    } else {
      newIndex = (xmlResultIndex - 1 + xmlSearchResults.length) % xmlSearchResults.length;
    }
    
    setXmlResultIndex(newIndex);
    const result = xmlSearchResults[newIndex];
    highlightXmlLine(result.lineNumber);
  };

  const cleanXmlContent = (xmlContent) => {
    if (!xmlContent) return xmlContent;
    
    try {
      // Cari posisi pertama dari tag <gmd (case insensitive)
      const gmdMatch = xmlContent.match(/<gmd[^>]*>/i);
      
      if (gmdMatch) {
        const gmdIndex = gmdMatch.index;
        // Ambil konten mulai dari tag <gmd
        const cleanedContent = xmlContent.substring(gmdIndex);
        return cleanedContent;
      }
      
      // Jika tidak ada tag <gmd, return konten asli
      return xmlContent;
    } catch (error) {
      console.error("Error cleaning XML content:", error);
      // Jika ada error, return konten asli
      return xmlContent;
    }
  };

  const fetchMetadata = async (url) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await axios.get(url);
      const xmlContent = response.data;
      
      // Bersihkan XML sebelum memproses
      const cleanedXml = cleanXmlContent(xmlContent);
      
      setRawXml(cleanedXml);
      parseXmlToForm(cleanedXml);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching metadata:", err);
      setError("Failed to fetch metadata file. Please try again.");
      setLoading(false);
    }
  };

  // Handle file uploads
  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // validasi dulu
    if (!validateFile(file, 'metadata')) return;

    setLoading(true);
    setError(null);
    setUploadedFileName(file.name);
    setMetadataFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target.result;
        
        // Bersihkan XML sebelum memproses
        const cleanedContent = cleanXmlContent(content);
        
        setRawXml(cleanedContent);
        parseXmlToForm(cleanedContent);
        setLoading(false);
      } catch (err) {
        console.error("Error reading file:", err);
        setError("Failed to read the uploaded file. Please check the file format.");
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setError("Error reading the file. Please try again.");
      setLoading(false);
    };

    reader.readAsText(file);
  };

  const parseXmlToForm = (xmlContent) => {
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      textNodeName: '#text'
    });
    
    try {
      const result = parser.parse(xmlContent);
      setXmlData(result);
      
      // Extract form structure from CSW XML
      const extractedFormStructure = extractFormStructure(result);
      setFormStructure(extractedFormStructure);
      
      // Initialize form data
      const initialFormData = {};
      extractedFormStructure.forEach(field => {
        initialFormData[field.path] = field.value || '';
      });
      
      setFormData(initialFormData);
    } catch (err) {
      console.error("Error parsing XML:", err);
      setError("Error parsing XML. The file may be invalid or corrupted.");
    }
  };

  const extractFormStructure = (xmlObj) => {
    const result = [];
    const traverseObj = (obj, path = [], parentLabel = '') => {
      if (!obj) return;
      
      Object.keys(obj).forEach(key => {
        const currentPath = [...path, key];
        const value = obj[key];
        
        // Skip attribute nodes in this traversal
        if (key.startsWith('@_')) return;
        
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
          const pathStr = currentPath.join('.');
          const label = key === '#text' ? 'Text Content' : 
                        key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1');
          result.push({
            path: pathStr,
            label: `${parentLabel ? parentLabel + ' > ' : ''}${label}`,
            value: value,
            type: typeof value
          });
        } else if (Array.isArray(value)) {
          value.forEach((item, index) => {
            if (typeof item === 'object' && item !== null) {
              traverseObj(item, [...currentPath, index], `${key}[${index}]`);
            } else {
              const pathStr = [...currentPath, index].join('.');
              const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1');
              result.push({
                path: pathStr,
                label: `${parentLabel ? parentLabel + ' > ' : ''}${label}[${index}]`,
                value: item,
                type: typeof item
              });
            }
          });
        } else if (typeof value === 'object' && value !== null) {
          traverseObj(value, currentPath, key);
        }
      });
    };
    
    traverseObj(xmlObj);
    return result;
  };

  const handleInputChange = (e, path) => {
    const newValue = e.target.value;
    
    setFormData(prevData => ({
      ...prevData,
      [path]: newValue
    }));
  };

  // UseEffect to update XML when form data changes
  useEffect(() => {
    if (Object.keys(formData).length > 0) {
      updateRawXml();
    }
  }, [formData]);

  const updateRawXml = () => {
    if (!xmlData) return;
    
    const updatedXmlData = updateXmlWithFormData();
    if (!updatedXmlData) return;
    
    const builder = new XMLBuilder({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      textNodeName: '#text',
      format: true,
      indentBy: '  '
    });
    
    try {
      const xml = builder.build(updatedXmlData);
      setRawXml(xml);
    } catch (error) {
      console.error("Error generating XML:", error);
      setError("Error generating XML.");
    }
  };

  const handleRawXmlChange = (e) => {
    const newXml = e.target.value;
    setRawXml(newXml);
    
    // Update form data when raw XML changes
    try {
      parseXmlToForm(newXml);
    } catch (error) {
      console.error("Error parsing XML:", error);
      setError("Error parsing XML. Please check your syntax.");
    }
  };

  // Function to add new field
  const handleAddField = (newField) => {
    // Add to form structure
    setFormStructure(prev => [...prev, newField]);
    
    // Add to form data
    setFormData(prev => ({
      ...prev,
      [newField.path]: newField.value || ''
    }));

    // Create XML structure for the new field
    addFieldToXmlData(newField.path, newField.value || '');
  };

  // Function to add a field to XML data structure
  const addFieldToXmlData = (path, value) => {
    if (!xmlData) return;
    
    const pathParts = path.split('.');
    const updatedXmlData = structuredClone(xmlData);
    
    let current = updatedXmlData;
    let parent = null;
    let lastKey = null;
    
    // Navigate through the path and create objects/arrays if they don't exist
    for (let i = 0; i < pathParts.length - 1; i++) {
      const part = pathParts[i];
      
      if (!isNaN(part)) {
        // Handle array indices
        const index = parseInt(part, 10);
        const arrayParent = pathParts[i-1];
        
        // Ensure the parent is an array with enough elements
        if (!Array.isArray(current[arrayParent])) {
          current[arrayParent] = [];
        }
        
        // Ensure the array has enough elements
        while (current[arrayParent].length <= index) {
          current[arrayParent].push({});
        }
        
        parent = current;
        lastKey = arrayParent;
        current = current[arrayParent][index];
      } else {
        // Handle object properties
        if (!current[part]) {
          // Create the object property if it doesn't exist
          current[part] = {};
        }
        parent = current;
        lastKey = part;
        current = current[part];
      }
    }
    
    // Set the value at the final path
    const lastPart = pathParts[pathParts.length - 1];
    
    if (!isNaN(lastPart)) {
      // Handle array index
      const index = parseInt(lastPart, 10);
      const arrayParent = pathParts[pathParts.length-2];
      
      if (!Array.isArray(current[arrayParent])) {
        current[arrayParent] = [];
      }
      
      while (current[arrayParent].length <= index) {
        current[arrayParent].push('');
      }
      
      current[arrayParent][index] = value;
    } else {
      // Handle object property
      current[lastPart] = value;
    }
    
    setXmlData(updatedXmlData);
    
    // Update raw XML after adding the field
    setTimeout(() => {
      updateRawXml();
    }, 100);
  };

  const clearForm = () => {
    const clearedData = {};
    Object.keys(formData).forEach(key => {
      clearedData[key] = '';
    });
    setFormData(clearedData);
  };

  // Improved XML update function with better handling of complex paths
  const updateXmlWithFormData = () => {
    if (!xmlData) return null;
    
    const newXmlData = structuredClone(xmlData);
    
    Object.entries(formData).forEach(([path, value]) => {
      const pathParts = path.split('.');
      
      // Function to recursively set a value at a nested path
      const setNestedValue = (obj, pathArr, val) => {
        if (pathArr.length === 0) return;
        
        const key = pathArr[0];
        
        if (pathArr.length === 1) {
          // We're at the final key
          obj[key] = val;
          return;
        }
        
        // Handle array index
        if (!isNaN(pathArr[1])) {
          const index = parseInt(pathArr[1], 10);
          
          if (!Array.isArray(obj[key])) {
            obj[key] = [];
          }
          
          while (obj[key].length <= index) {
            obj[key].push(typeof obj[key][0] === 'object' ? {} : '');
          }
          
          setNestedValue(obj[key][index], pathArr.slice(2), val);
          return;
        }
        
        // Handle object property
        if (obj[key] === undefined || obj[key] === null) {
          obj[key] = {};
        }
        
        if (typeof obj[key] !== 'object' || Array.isArray(obj[key])) {
          // If the current path is not an object, convert it to an object
          // This happens when the XML structure doesn't match our expected path
          obj[key] = {};
        }
        
        setNestedValue(obj[key], pathArr.slice(1), val);
      };
      
      setNestedValue(newXmlData, pathParts, value);
    });
    
    return newXmlData;
  };

  const saveAsXml = () => {
    try {
      const filename = uploadedFileName || 'updated-metadata.xml';
      const blob = new Blob([rawXml], { type: 'text/xml;charset=utf-8' });
      
      // Ini akan memunculkan Save As dialog
      saveAs(blob, filename, { autoBom: true });
      
      // Kalau mau simpan ke state
      setMetadataFile(new File([blob], filename, { type: 'text/xml' }));
    } catch (error) {
      console.error("Error saving XML:", error);
      setError("Error saving XML file");
    }
  };  

  // Function to create XML file from current raw XML
  const createXmlFileFromRawXml = () => {
    try {
      const filename = uploadedFileName || 'metadata.xml';
      const blob = new Blob([rawXml], { type: 'text/xml;charset=utf-8' });
      return new File([blob], filename, { type: 'text/xml' });
    } catch (error) {
      console.error("Error creating XML file:", error);
      setError("Error creating XML file");
      return null;
    }
  };

  // Function to open publish confirmation dialog
  const handlePublishClick = () => {
    setPublishDialogOpen(true);
  };

  // Function to publish metadata
  const publishMetadata = (uuid) => {
    if (!uuid) {
      swal("Error", "Missing dataset UUID for publishing", "error", {
        buttons: false,
        timer: 2000,
      });
      return;
    }

    setIsPublishing(true);

    // Create updated XML file
    const metadataFileToPublish = createXmlFileFromRawXml();
    if (!metadataFileToPublish) {
      setIsPublishing(false);
      return;
    }

  // ✅ Validasi dan tampilkan pesan error spesifik
  const validation = validateFile(metadataFileToPublish, 'metadata');
  if (!validation.valid) {
    setIsPublishing(false);
    swal("Error", validation.message, "error", {
      buttons: false,
      timer: 3000,
    });
    return;
  }

    dispatch(create(uuid, metadataFileToPublish))
      .then((data) => {
        setIsPublishing(false);
        setPublishDialogOpen(false);
        
        swal("Success", "Metadata berhasil dipublish!", "success", {
          buttons: false,
          timer: 2000,
        });
        
        // Refresh the CSW publications list
        dispatch(retrieve());
        
        // Close the dialog
        handleClose();
      })
      .catch((e) => {
        setIsPublishing(false);
        setPublishDialogOpen(false);
        
        swal("Error", e.response?.data?.message || "Failed to publish metadata", "error", {
          buttons: false,
          timer: 7000,
        });
        console.log(e);
      });
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    
    // Reset search when changing tabs
    if (newValue === 0) {
      setXmlSearchQuery('');
      setXmlSearchResults([]);
      setXmlResultIndex(-1);
    } else {
      setFormSearchQuery('');
      setFormSearchResults([]);
      setFormResultIndex(-1);
      setHighlightedFieldPath(null);
    }
  };
  
  const handleClose = () => {
    setXmlData(null);
    setFormData({});
    setFormStructure([]);
    setRawXml('');
    setActiveTab(0);
    setError(null);
    setUploadedFileName('');
    setFormSearchQuery('');
    setXmlSearchQuery('');
    setFormSearchResults([]);
    setXmlSearchResults([]);
    setFormResultIndex(-1);
    setXmlResultIndex(-1);
    setHighlightedFieldPath(null);
    setMetadataFile(null);
    setFileErrors({ metadata: "" });
    onClose();
  };  

  const handleFormSearchChange = (e) => {
    setFormSearchQuery(e.target.value);
  };

  const handleXmlSearchChange = (e) => {
    setXmlSearchQuery(e.target.value);
  };

  const clearFormSearch = () => {
    setFormSearchQuery('');
    setFormSearchResults([]);
    setFormResultIndex(-1);
    setHighlightedFieldPath(null);
  };

  const clearXmlSearch = () => {
    setXmlSearchQuery('');
    setXmlSearchResults([]);
    setXmlResultIndex(-1);
  };

  // Render search bar based on active tab
  const renderSearchBar = () => {
    if (activeTab === 0) {
      // Form search
      return (
        <TextField
          fullWidth
          placeholder="Cari pada isi form..."
          value={formSearchQuery}
          onChange={handleFormSearchChange}
          variant="outlined"
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                {formSearchQuery && (
                  <>
                    <Typography variant="body2" color="textSecondary" sx={{ mr: 1 }}>
                      {formSearchResults.length > 0 ? 
                        `${formResultIndex + 1}/${formSearchResults.length}` : 
                        '0 results'}
                    </Typography>
                    <IconButton 
                      size="small" 
                      onClick={() => navigateFormResults('prev')}
                      disabled={formSearchResults.length === 0}
                    >
                      <KeyboardArrowUpIcon />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      onClick={() => navigateFormResults('next')}
                      disabled={formSearchResults.length === 0}
                    >
                      <KeyboardArrowDownIcon />
                    </IconButton>
                    <IconButton size="small" onClick={clearFormSearch}>
                      <CloseIcon />
                    </IconButton>
                  </>
                )}
              </InputAdornment>
            )
          }}
        />
      );
    } else {
      // XML search
      return (
        <TextField
          fullWidth
          placeholder="Search in XML..."
          value={xmlSearchQuery}
          onChange={handleXmlSearchChange}
          variant="outlined"
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                {xmlSearchQuery && (
                  <>
                    <Typography variant="body2" color="textSecondary" sx={{ mr: 1 }}>
                      {xmlSearchResults.length > 0 ? 
                        `${xmlResultIndex + 1}/${xmlSearchResults.length}` : 
                        '0 results'}
                    </Typography>
                    <IconButton 
                      size="small" 
                      onClick={() => navigateXmlResults('prev')}
                      disabled={xmlSearchResults.length === 0}
                    >
                      <KeyboardArrowUpIcon />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      onClick={() => navigateXmlResults('next')}
                      disabled={xmlSearchResults.length === 0}
                    >
                      <KeyboardArrowDownIcon />
                    </IconButton>
                    <IconButton size="small" onClick={clearXmlSearch}>
                      <CloseIcon />
                    </IconButton>
                  </>
                )}
              </InputAdornment>
            )
          }}
        />
      );
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="xl"
      fullWidth
      aria-labelledby="metadata-editor-dialog-title"
      sx={{ 
        '& .MuiDialog-paper': { 
          height: '90vh',
          display: 'flex',
          flexDirection: 'column'
        } 
      }}
    >
      <AppBar position="static" color="default" elevation={0}>
        <Toolbar>
          <DialogTitle 
            id="metadata-editor-dialog-title"
            sx={{ ml: 2, p: 0, flexGrow: 1 }}
          >
            CSW Metadata Editor
          </DialogTitle>
          <Box sx={{ ml: 'auto' }}>
            <Button onClick={handleClose} color="primary">
              Tutup
            </Button>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Fixed Header with Actions */}
      <Box sx={{ 
        p: 2, 
        borderBottom: '1px solid rgba(0, 0, 0, 0.12)', 
        position: 'sticky', 
        top: 0, 
        backgroundColor: 'background.paper',
        zIndex: 1
      }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            {/* <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => setAddFieldDialogOpen(true)}
            >
              Add New Field
            </Button>
            <Button
              variant="outlined"
              startIcon={<ClearAllIcon />}
              onClick={clearForm}
            >
              Clear Form
            </Button> */}
            <Button
              variant="outlined"
              component="label"
              startIcon={<UploadFileIcon />}
            >
              Unggah XML Baru
              <Input
                type="file"
                sx={{ display: 'none' }}
                inputProps={{ accept: '.xml' }}
                onChange={handleFileUpload}
              />
            </Button>
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button
              variant="contained"
              color="secondary"
              startIcon={<SaveAltIcon />}
              onClick={saveAsXml}
            >
              Simpan XML
            </Button>
            {dataUuid && (
              <Button
                variant="contained"
                color="primary"
                startIcon={<PublishIcon />}
                onClick={handlePublishClick}
                disabled={loading || isPublishing}
              >
                Publikasi Metadata
              </Button>
            )}
          </Stack>
        </Box>
        
        {/* Tab-specific Search Box */}
        <Box sx={{ mb: 1 }}>
          {renderSearchBar()}
        </Box>
            
        {uploadedFileName && (
          <Typography variant="subtitle2">
            Working with: {uploadedFileName}
          </Typography>
        )}
        {fileErrors.metadata && (
          <Typography color="error" variant="body2">
            {fileErrors.metadata}
          </Typography>
        )}
          
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mt: 1 }}>
          <Tabs 
            value={activeTab} 
            onChange={handleTabChange} 
            aria-label="metadata editor tabs"
            indicatorColor="primary"
            textColor="primary"
          >
            <Tab label="Tampilan Form" {...a11yProps(0)} />
            <Tab label="Tampilan XML" {...a11yProps(1)} />
          </Tabs>
        </Box>
      </Box>

      {/* Main Content */}
      <DialogContent 
        dividers 
        ref={dialogContentRef}
        sx={{ 
          p: 0, 
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <DialogContentText color="error" sx={{ p: 2 }}>
            {error}
          </DialogContentText>
        ) : (
          <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
            <TabPanel value={activeTab} index={0}>
              <Box sx={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
                <Box sx={{ flexShrink: 0, height: '100%' }}>
                <CustomTreeView 
                  treeData={buildTreeFromFormStructure(formStructure)} 
                  onItemClick={(item) => {
                    setHighlightedFieldPath(item.path);
                    setFormSearchQuery('');
                  }}
                  width={treeWidth}
                  onDrag={handleMouseDown}
                  expandedKeys={expandedKeys}
                  setExpandedKeys={setExpandedKeys}
                />

                </Box>
                
                <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
                  <Typography variant="h5" gutterBottom>Edit Metadata</Typography>
                  <Grid container spacing={3}>
                    {formStructure.map((field, index) => (
                      <Grid item xs={12} md={6} key={index}>
                        <FormField 
                          field={field} 
                          value={formData[field.path] || ''} 
                          onChange={handleInputChange} 
                          highlight={field.path === highlightedFieldPath}
                        />
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              </Box>
            </TabPanel>

            
            <TabPanel value={activeTab} index={1}>
              <Box sx={{ overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Typography variant="h5" gutterBottom>
                  Edit Raw XML
                </Typography>
                
                <TextField
                  multiline
                  fullWidth
                  minRows={20}
                  maxRows={24}
                  value={rawXml}
                  onChange={handleRawXmlChange}
                  variant="outlined"
                  sx={{ flexGrow: 1 }}
                  InputProps={{
                    style: { 
                      fontFamily: 'monospace',
                      fontSize: '0.9rem',
                      whiteSpace: 'pre',
                      height: '100%'
                    }
                  }}
                  ref={xmlEditorRef}
                />
              </Box>
            </TabPanel>
          </Box>
        )}
      </DialogContent>

      {/* Add Field Dialog */}
      <AddFieldDialog 
        open={addFieldDialogOpen}
        onClose={() => setAddFieldDialogOpen(false)}
        onAdd={handleAddField}
      />

      {/* Publish Dialog */}
      <PublishDialog
        open={publishDialogOpen}
        onClose={() => setPublishDialogOpen(false)}
        onPublish={publishMetadata}
        uuid={dataUuid}
        isPublishing={isPublishing}
      />
    </Dialog>
  );
}

export default CSWMetadataEditorDialog;
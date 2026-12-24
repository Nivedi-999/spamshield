// src/services/emailService.js
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';


// GET EMAILS
export const getEmails = async (page = 1, perPage = 20, filters = {}) => {
  try {
    const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
    const add = (key, value) => {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
    };

    add('query', filters.query || filters.searchTerm);
    const status = filters.phishingStatus && filters.phishingStatus !== 'all'
      ? filters.phishingStatus
      : filters.status;
    add('status', status);
    add('from', filters.sender?.trim());
    add('recipient', filters.recipient?.trim());
    const localDate = (date) => date && [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
    add('date_from', localDate(filters.dateFrom));
    add('date_to', localDate(filters.dateTo));
    add('detection_method', filters.detectionMethod && filters.detectionMethod !== 'all'
      ? filters.detectionMethod
      : undefined);
    if (filters.hasAttachment && filters.hasAttachment !== 'all') {
      add('has_attachment', filters.hasAttachment === 'yes');
    }
    if (Array.isArray(filters.phishingScoreRange) &&
        (filters.phishingScoreRange[0] !== 0 || filters.phishingScoreRange[1] !== 100)) {
      add('min_score', filters.phishingScoreRange[0]);
      add('max_score', filters.phishingScoreRange[1]);
    }
    const tags = Array.isArray(filters.tags) && filters.tags.length
      ? filters.tags
      : (filters.tag ? [filters.tag] : []);
    tags.forEach((tag) => params.append('tag', tag.toLowerCase()));

    const response = await axios.get(`${API_URL}/emails/?${params}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching emails:', error);
    throw error;
  }
};

// UPDATE STATUS
export const updateEmailStatus = async (emailId, isPhishing) => {
  try {
    const response = await axios.post(
      `${API_URL}/emails/${emailId}/update-status`,
      { is_phishing: isPhishing },
      { withCredentials: true }
    );
    return response.data;
  } catch (error) {
    console.error('Failed to update email status:', error);
    throw error;
  }
};

// SYNC EMAILS
export const syncEmails = async () => {
  try {
    const response = await axios.get(`${API_URL}/emails/sync`, { withCredentials: true });
    return response.data;
  } catch (error) {
    console.error('Error syncing emails:', error);
    throw error;
  }
};

// GET EMAIL BY ID
export const getEmailById = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/emails/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching email ${id}:`, error);
    throw error;
  }
};

// TRENDS
export const getPhishingTrends = async () => {
  try {
    const response = await axios.get(`${API_URL}/emails/trends`, { withCredentials: true });
    console.log('Trends loaded:', response.data); // ← DEBUG
    return response.data;
  } catch (error) {
    console.error('Failed to load trends:', error);
    // Fallback: show empty chart
    return {
      labels: [],
      datasets: []
    };
  }
};

// ANALYZE
export const analyzeEmail = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/emails/${id}/analyze`);
    return response.data;
  } catch (error) {
    console.error(`Error analyzing email ${id}:`, error);
    throw error;
  }
};

// STATS
export const getEmailStats = async () => {
  try {
    const response = await axios.get(`${API_URL}/api/stats`);
    return response.data;
  } catch (error) {
    console.error('Error fetching email stats:', error);
    throw error;
  }
};

// UPDATE TAG
export const updateEmailTag = async (emailId, tag) => {
  try {
    const response = await axios.patch(
      `${API_URL}/emails/${emailId}/tag`,
      { tag: tag || null },
      { withCredentials: true }
    );
    return response.data;
  } catch (error) {
    const msg = error.response?.data?.error || 'Failed to update tag';
    throw new Error(msg);
  }
};

// AI ANALYSIS
export const analyzeEmailWithAI = async (emailId, onChunk, onError, onComplete) => {
  try {
    const response = await fetch(`${API_URL}/emails/${emailId}/analyze_with_ai`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) throw new Error('Failed to start analysis');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            onComplete();
            return;
          }
          try {
            const parsed = JSON.parse(data);
            if (parsed.error) onError(parsed.error);
            if (parsed.text) onChunk(parsed.text);
          } catch (e) {
            console.error('Parse error:', e);
          }
        }
      }
    }
  } catch (error) {
    onError(error.message);
  }
};

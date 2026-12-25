// Hybrid data layer - Supabase + localStorage fallback
import { supabase } from './supabaseClient';

class Store {
  constructor() {
    this.useSupabase = true;
    this.init();
  }

  async init() {
    // Check if we can connect to Supabase
    try {
      const { data, error } = await supabase.from('polls').select('id').limit(1);
      if (error) {
        console.warn('Supabase connection failed, falling back to localStorage');
        this.useSupabase = false;
      }
    } catch (err) {
      console.warn('Supabase connection failed, falling back to localStorage');
      this.useSupabase = false;
    }
  }

  // Polls
  async getPolls() {
    if (this.useSupabase) {
      const { data, error } = await supabase.from('polls').select('*');
      if (error) throw error;
      return data;
    } else {
      return this.getFromLocalStorage('polls', []);
    }
  }

  async getPollById(id) {
    if (this.useSupabase) {
      const { data, error } = await supabase.from('polls').select('*').eq('id', id).single();
      if (error) throw error;
      return data;
    } else {
      const polls = await this.getPolls();
      return polls.find(poll => poll.id === id);
    }
  }

  async createPoll(pollData) {
    if (this.useSupabase) {
      // Ensure image_url is handled properly
      const pollWithImage = { ...pollData };
      if (pollData.image_url) {
        pollWithImage.image_url = pollData.image_url;
      }

      const { data, error } = await supabase.from('polls').insert([pollWithImage]).select();
      if (error) throw error;
      return data[0];
    } else {
      // Fallback to localStorage
      const polls = await this.getPolls();
      const newPoll = { ...pollData, id: Date.now() };
      polls.push(newPoll);
      this.setInLocalStorage('polls', polls);
      return newPoll;
    }
  }

  async updatePoll(id, pollData) {
    if (this.useSupabase) {
      // Ensure image_url is handled properly
      const pollWithImage = { ...pollData };
      if (pollData.image_url) {
        pollWithImage.image_url = pollData.image_url;
      }

      const { data, error } = await supabase.from('polls').update(pollWithImage).eq('id', id).select();
      if (error) throw error;
      return data[0];
    } else {
      // Fallback to localStorage
      const polls = await this.getPolls();
      const index = polls.findIndex(poll => poll.id === id);
      if (index !== -1) {
        polls[index] = { ...polls[index], ...pollData };
        this.setInLocalStorage('polls', polls);
        return polls[index];
      }
      return null;
    }
  }

  // Votes
  async getVotes() {
    if (this.useSupabase) {
      const { data, error } = await supabase.from('votes').select('*');
      if (error) throw error;
      return data;
    } else {
      return this.getFromLocalStorage('votes', []);
    }
  }

  async createVote(voteData) {
    if (this.useSupabase) {
      const { data, error } = await supabase.from('votes').insert([voteData]).select();
      if (error) throw error;
      return data[0];
    } else {
      // Fallback to localStorage
      const votes = await this.getVotes();
      const newVote = { ...voteData, id: Date.now() };
      votes.push(newVote);
      this.setInLocalStorage('votes', votes);
      return newVote;
    }
  }

  // Helper methods for localStorage fallback
  getFromLocalStorage(key, defaultValue) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error(`Error reading from localStorage for key ${key}:`, error);
      return defaultValue;
    }
  }

  setInLocalStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error writing to localStorage for key ${key}:`, error);
    }
  }
}

// Create a singleton instance
export const store = new Store();
export const TICU_API_BASE = 'https://ticu-backend.vercel.app/api';

export interface TICUBook {
  id: number;
  title: string;
  author: string;
  description?: string;
  format?: string;
  price?: string;
  image_url?: string;
  category?: string;
  isbn?: string;
  published_date?: string;
}

export interface TICUCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
}

export async function fetchTICUBooks(): Promise<TICUBook[]> {
  try {
    const response = await fetch(`${TICU_API_BASE}/public/books`);
    if (!response.ok) {
      throw new Error(`Failed to fetch books: ${response.status}`);
    }
    const data = await response.json();
    return data.books || data.data || data || [];
  } catch (error) {
    console.error('Failed to fetch TICU books:', error);
    return [];
  }
}

export async function fetchTICUBookDetail(id: number): Promise<TICUBook | null> {
  try {
    const response = await fetch(`${TICU_API_BASE}/public/books/${id}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch book: ${response.status}`);
    }
    const data = await response.json();
    return data.book || data.data || data || null;
  } catch (error) {
    console.error('Failed to fetch TICU book detail:', error);
    return null;
  }
}

export async function fetchTICUCategories(): Promise<TICUCategory[]> {
  try {
    const response = await fetch(`${TICU_API_BASE}/public/categories`);
    if (!response.ok) {
      throw new Error(`Failed to fetch categories: ${response.status}`);
    }
    const data = await response.json();
    return data.categories || data.data || data || [];
  } catch (error) {
    console.error('Failed to fetch TICU categories:', error);
    return [];
  }
}
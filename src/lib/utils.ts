import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Generates a URL-friendly slug from a string.
 * Converts to lowercase, replaces spaces/special chars with hyphens, removes duplicates.
 * Falls back to a unique timestamp-based slug if input is empty.
 */
export function generateSlug(input: string): string {
  if (!input || !input.trim()) {
    // Generate a unique slug if input is empty
    return `item-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
  }

  return input
    .toLowerCase()
    .trim()
    // Replace spaces and underscores with hyphens
    .replace(/[\s_]+/g, '-')
    // Remove special characters except hyphens
    .replace(/[^a-z0-9-]/g, '')
    // Replace multiple consecutive hyphens with a single hyphen
    .replace(/-+/g, '-')
    // Remove leading and trailing hyphens
    .replace(/^-+|-+$/g, '')
    // Limit length to 100 characters
    .substring(0, 100)
    // Remove trailing hyphen if truncated
    .replace(/-+$/, '')
}


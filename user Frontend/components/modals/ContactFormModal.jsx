'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api/services';

export default function ContactFormModal({ open, onOpenChange }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors = {};
    
    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.length > 100) {
      newErrors.name = 'Name must not exceed 100 characters';
    }
    
    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    } else if (formData.email.length > 255) {
      newErrors.email = 'Email must not exceed 255 characters';
    }
    
    // Subject validation
    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    } else if (formData.subject.length > 200) {
      newErrors.subject = 'Subject must not exceed 200 characters';
    }
    
    // Message validation
    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    } else if (formData.message.length > 5000) {
      newErrors.message = 'Message must not exceed 5000 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Call the contact API
      const response = await api.sendContactMessage({
        name: formData.name.trim(),
        email: formData.email.trim(),
        subject: formData.subject.trim(),
        message: formData.message.trim(),
      });
      
      // Show success message - ensure toast is called
      const successMessage = response?.message || 'Message sent successfully! We\'ll get back to you soon.';
      toast.success(successMessage, {
        duration: 4000,
      });
      
      // Reset form
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: '',
      });
      setErrors({});
      
      // Close modal after a short delay to show the toast
      setTimeout(() => {
        onOpenChange(false);
      }, 500);
    } catch (error) {
      console.error('Failed to send message:', error);
      
      // Handle validation errors (array of messages)
      if (error.validationErrors && Array.isArray(error.validationErrors)) {
        // Show first validation error as primary message
        const errorMsg = error.validationErrors[0] || 'Validation error occurred';
        toast.error(errorMsg, {
          duration: 5000,
        });
        
        // Set field-specific errors if we can parse them
        const fieldErrors = {};
        error.validationErrors.forEach(msg => {
          if (msg.toLowerCase().includes('name')) fieldErrors.name = msg;
          else if (msg.toLowerCase().includes('email')) fieldErrors.email = msg;
          else if (msg.toLowerCase().includes('subject')) fieldErrors.subject = msg;
          else if (msg.toLowerCase().includes('message')) fieldErrors.message = msg;
        });
        
        if (Object.keys(fieldErrors).length > 0) {
          setErrors(fieldErrors);
        }
      } else {
        // Handle other errors
        const errorMessage = error.message || 'Failed to send message. Please try again.';
        toast.error(errorMessage, {
          duration: 5000,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-gradient-to-b from-[#1a0b2e]/95 via-[#271545]/95 to-[#1a0b2e]/95 backdrop-blur-xl border border-white/20 shadow-[0_20px_60px_rgba(0,0,0,0.5)] rounded-2xl max-w-lg w-[calc(100%-2rem)] sm:w-full p-0 overflow-hidden">
        <DialogHeader className="px-6 sm:px-8 pt-6 sm:pt-8 pb-4 border-b border-white/10">
          <DialogTitle className="text-2xl sm:text-3xl font-bold text-white text-left">
            Send me a message
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="px-6 sm:px-8 py-6 sm:py-8 space-y-5 sm:space-y-6">
          {/* Name Field */}
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-semibold text-purple-200">
              Name <span className="text-pink-400">*</span>
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="Your Name"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              maxLength={100}
              className={`w-full px-4 py-3 bg-white/5 border rounded-xl text-white placeholder:text-gray-500 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all ${
                errors.name ? 'border-red-500/50 bg-red-500/10' : 'border-white/20'
              }`}
              disabled={isSubmitting}
            />
            {errors.name && (
              <p className="text-sm text-red-400 mt-1">{errors.name}</p>
            )}
          </div>

          {/* Email Field */}
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-semibold text-purple-200">
              Email <span className="text-pink-400">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="Your Email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              maxLength={255}
              className={`w-full px-4 py-3 bg-white/5 border rounded-xl text-white placeholder:text-gray-500 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all ${
                errors.email ? 'border-red-500/50 bg-red-500/10' : 'border-white/20'
              }`}
              disabled={isSubmitting}
            />
            {errors.email && (
              <p className="text-sm text-red-400 mt-1">{errors.email}</p>
            )}
          </div>

          {/* Subject Field */}
          <div className="space-y-2">
            <Label htmlFor="subject" className="text-sm font-semibold text-purple-200">
              Subject <span className="text-pink-400">*</span>
            </Label>
            <Input
              id="subject"
              type="text"
              placeholder="What's this about?"
              value={formData.subject}
              onChange={(e) => handleChange('subject', e.target.value)}
              maxLength={200}
              className={`w-full px-4 py-3 bg-white/5 border rounded-xl text-white placeholder:text-gray-500 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all ${
                errors.subject ? 'border-red-500/50 bg-red-500/10' : 'border-white/20'
              }`}
              disabled={isSubmitting}
            />
            {errors.subject && (
              <p className="text-sm text-red-400 mt-1">{errors.subject}</p>
            )}
          </div>

          {/* Message Field */}
          <div className="space-y-2">
            <Label htmlFor="message" className="text-sm font-semibold text-purple-200">
              Message <span className="text-pink-400">*</span>
            </Label>
            <Textarea
              id="message"
              placeholder="Tell me about your project..."
              value={formData.message}
              onChange={(e) => handleChange('message', e.target.value)}
              rows={6}
              maxLength={5000}
              className={`w-full px-4 py-3 bg-white/5 border rounded-xl resize-y text-white placeholder:text-gray-500 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all ${
                errors.message ? 'border-red-500/50 bg-red-500/10' : 'border-white/20'
              }`}
              disabled={isSubmitting}
            />
            {errors.message && (
              <p className="text-sm text-red-400 mt-1">{errors.message}</p>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(236,72,153,0.4)] hover:shadow-[0_12px_32px_rgba(236,72,153,0.5)] hover:scale-[1.02]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  <span>Send Message</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}


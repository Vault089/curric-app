'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/use-toast'
import {
  Save,
  Eye,
  Upload,
  Building2,
  Loader2,
  ExternalLink,
  Globe,
  Mail,
  Phone,
} from 'lucide-react'

interface SchoolProfileEditorProps {
  profile: {
    id: string
    org_name: string
    org_type: string | null
    country: string
    city: string | null
    website: string | null
    description: string | null
    logo_url: string | null
    contact_email: string | null
    contact_phone: string | null
  }
}

const ORG_TYPES = [
  'International School',
  'Language Center',
  'University',
  'Online School',
  'Private Tutoring',
  'Government School',
  'Other',
]

const COUNTRIES = [
  'Vietnam', 'Thailand', 'China', 'South Korea', 'Japan',
  'Cambodia', 'Myanmar', 'Taiwan', 'Malaysia', 'Indonesia',
  'Saudi Arabia', 'UAE', 'Qatar', 'Kuwait', 'Bahrain',
  'Oman', 'Jordan', 'Egypt', 'Turkey', 'Mexico',
  'Colombia', 'Brazil', 'Spain', 'France', 'Germany',
  'Czech Republic', 'Poland', 'Hungary', 'Georgia', 'Russia',
]

export default function SchoolProfileEditor({ profile }: SchoolProfileEditorProps) {
  const router = useRouter()
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const logoInputRef = useRef<HTMLInputElement>(null)
  const [logoPreview, setLogoPreview] = useState(profile.logo_url || '')

  const [formData, setFormData] = useState({
    org_name: profile.org_name || '',
    org_type: profile.org_type || '',
    country: profile.country || '',
    city: profile.city || '',
    website: profile.website || '',
    description: profile.description || '',
    contact_email: profile.contact_email || '',
    contact_phone: profile.contact_phone || '',
  })

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSave = async () => {
    if (!formData.org_name.trim()) {
      toast({ title: 'Error', description: 'Organization name is required.', variant: 'destructive' })
      return
    }
    if (!formData.country) {
      toast({ title: 'Error', description: 'Country is required.', variant: 'destructive' })
      return
    }

    setIsSaving(true)
    try {
      const response = await fetch('/api/school-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save profile')
      }

      toast({ title: 'Profile updated', description: 'Your school profile has been saved.' })
      router.refresh()
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Something went wrong.', variant: 'destructive' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast({ title: 'Error', description: 'Please upload an image file.', variant: 'destructive' })
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'Error', description: 'Image must be under 5MB.', variant: 'destructive' })
      return
    }

    setIsUploading(true)
    try {
      const previewUrl = URL.createObjectURL(file)
      setLogoPreview(previewUrl)

      // Upload to Supabase Storage
      const formDataObj = new FormData()
      formDataObj.append('file', file)
      formDataObj.append('type', 'logo')

      const response = await fetch('/api/upload-logo', {
        method: 'POST',
        body: formDataObj,
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed')
      }

      setLogoPreview(data.url)
      toast({ title: 'Logo uploaded', description: 'Your school logo has been updated.' })
      router.refresh()
    } catch {
      toast({ title: 'Error', description: 'Upload failed.', variant: 'destructive' })
    } finally {
      setIsUploading(false)
      if (logoInputRef.current) logoInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">School Profile</h1>
          <p className="text-muted-foreground mt-1">
            Manage your organization's profile that teachers will see.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/profile/${profile.id}`} target="_blank">
              <Eye className="h-4 w-4 mr-1.5" />
              Preview
              <ExternalLink className="h-3 w-3 ml-1" />
            </Link>
          </Button>
          <Button size="sm" onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-1.5" />
            )}
            Save Profile
          </Button>
        </div>
      </div>

      {/* Logo & Basic Info */}
      <Card>
        <CardHeader>
          <CardTitle>Organization Details</CardTitle>
          <CardDescription>
            Basic information about your school or organization.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start gap-6">
            <div className="shrink-0">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="School logo"
                  className="h-24 w-24 rounded-lg object-cover border-2 border-muted"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-lg bg-muted border-2 border-dashed border-muted-foreground/25">
                  <Building2 className="h-10 w-10 text-muted-foreground/50" />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <input
                type="file"
                ref={logoInputRef}
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => logoInputRef.current?.click()}
                disabled={isUploading}
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4 mr-1.5" />
                )}
                {logoPreview ? 'Change Logo' : 'Upload Logo'}
              </Button>
              <p className="text-xs text-muted-foreground">
                JPG, PNG or WebP. Max 5MB. Recommended: 200x200px.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="org_name">Organization Name *</Label>
              <Input
                id="org_name"
                value={formData.org_name}
                onChange={e => updateField('org_name', e.target.value)}
                placeholder="e.g. Saigon International Academy"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="org_type">Organization Type</Label>
              <Select
                value={formData.org_type}
                onValueChange={(value) => updateField('org_type', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {ORG_TYPES.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="country">Country *</Label>
              <Select
                value={formData.country}
                onValueChange={(value) => updateField('country', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.map(country => (
                    <SelectItem key={country} value={country}>{country}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={e => updateField('city', e.target.value)}
                placeholder="e.g. Ho Chi Minh City"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">About Your Organization</Label>
            <Textarea
              id="description"
              rows={5}
              value={formData.description}
              onChange={e => updateField('description', e.target.value)}
              placeholder="Tell teachers about your school, teaching environment, culture, and what makes you a great place to work..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card>
        <CardHeader>
          <CardTitle>Contact Information</CardTitle>
          <CardDescription>
            How teachers can reach you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="contact_email" className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                Contact Email
              </Label>
              <Input
                id="contact_email"
                type="email"
                value={formData.contact_email}
                onChange={e => updateField('contact_email', e.target.value)}
                placeholder="hr@school.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact_phone" className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                Contact Phone
              </Label>
              <Input
                id="contact_phone"
                type="tel"
                value={formData.contact_phone}
                onChange={e => updateField('contact_phone', e.target.value)}
                placeholder="+84 123 456 789"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="website" className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" />
              Website
            </Label>
            <Input
              id="website"
              type="url"
              value={formData.website}
              onChange={e => updateField('website', e.target.value)}
              placeholder="https://www.school.com"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

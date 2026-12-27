// Generated from the migrated PostgreSQL schema by scripts/postgres-check.mjs --types
export type Database = { public: {
  Tables: {
    admin_profiles: {
      Row: {
        id: string
        user_id: string
        full_name: string
        role: string
        is_active: boolean
        created_at: string
      }
      Insert: {
        id?: string
        user_id: string
        full_name: string
        role: string
        is_active?: boolean
        created_at?: string
      }
      Update: {
        id?: string
        user_id?: string
        full_name?: string
        role?: string
        is_active?: boolean
        created_at?: string
      }
      Relationships: []
    }
    categories: {
      Row: {
        id: string
        name: string
        name_marathi: string | null
        slug: string
        parent_id: string | null
        image_url: string | null
        display_order: number
        is_active: boolean
        created_at: string
      }
      Insert: {
        id?: string
        name: string
        name_marathi?: string | null
        slug: string
        parent_id?: string | null
        image_url?: string | null
        display_order?: number
        is_active?: boolean
        created_at?: string
      }
      Update: {
        id?: string
        name?: string
        name_marathi?: string | null
        slug?: string
        parent_id?: string | null
        image_url?: string | null
        display_order?: number
        is_active?: boolean
        created_at?: string
      }
      Relationships: [{"foreignKeyName":"categories_parent_id_fkey","columns":["parent_id"],"isOneToOne":false,"referencedRelation":"categories","referencedColumns":["id"]}]
    }
    collections: {
      Row: {
        id: string
        name: string
        name_marathi: string | null
        slug: string
        description: string | null
        cover_image_url: string | null
        is_featured: boolean
        display_order: number
        is_active: boolean
        created_at: string
      }
      Insert: {
        id?: string
        name: string
        name_marathi?: string | null
        slug: string
        description?: string | null
        cover_image_url?: string | null
        is_featured?: boolean
        display_order?: number
        is_active?: boolean
        created_at?: string
      }
      Update: {
        id?: string
        name?: string
        name_marathi?: string | null
        slug?: string
        description?: string | null
        cover_image_url?: string | null
        is_featured?: boolean
        display_order?: number
        is_active?: boolean
        created_at?: string
      }
      Relationships: []
    }
    custom_design_requests: {
      Row: {
        id: string
        customer_name: string
        customer_phone: string
        category_id: string | null
        reference_product_id: string | null
        requirements: string
        status: string
        created_at: string
        updated_at: string
      }
      Insert: {
        id?: string
        customer_name: string
        customer_phone: string
        category_id?: string | null
        reference_product_id?: string | null
        requirements: string
        status?: string
        created_at?: string
        updated_at?: string
      }
      Update: {
        id?: string
        customer_name?: string
        customer_phone?: string
        category_id?: string | null
        reference_product_id?: string | null
        requirements?: string
        status?: string
        created_at?: string
        updated_at?: string
      }
      Relationships: [{"foreignKeyName":"custom_design_requests_category_id_fkey","columns":["category_id"],"isOneToOne":false,"referencedRelation":"categories","referencedColumns":["id"]},{"foreignKeyName":"custom_design_requests_reference_product_id_fkey","columns":["reference_product_id"],"isOneToOne":false,"referencedRelation":"products","referencedColumns":["id"]}]
    }
    custom_request_images: {
      Row: {
        id: string
        request_id: string
        storage_path: string
        created_at: string
      }
      Insert: {
        id?: string
        request_id: string
        storage_path: string
        created_at?: string
      }
      Update: {
        id?: string
        request_id?: string
        storage_path?: string
        created_at?: string
      }
      Relationships: [{"foreignKeyName":"custom_request_images_request_id_fkey","columns":["request_id"],"isOneToOne":false,"referencedRelation":"custom_design_requests","referencedColumns":["id"]}]
    }
    product_collections: {
      Row: {
        product_id: string
        collection_id: string
        filters: string[]
      }
      Insert: {
        product_id: string
        collection_id: string
        filters?: string[]
      }
      Update: {
        product_id?: string
        collection_id?: string
        filters?: string[]
      }
      Relationships: [{"foreignKeyName":"product_collections_collection_id_fkey","columns":["collection_id"],"isOneToOne":false,"referencedRelation":"collections","referencedColumns":["id"]},{"foreignKeyName":"product_collections_product_id_fkey","columns":["product_id"],"isOneToOne":false,"referencedRelation":"products","referencedColumns":["id"]}]
    }
    product_images: {
      Row: {
        id: string
        product_id: string
        storage_path: string
        alt_text: string
        is_primary: boolean
        display_order: number
        created_at: string
      }
      Insert: {
        id?: string
        product_id: string
        storage_path: string
        alt_text: string
        is_primary?: boolean
        display_order?: number
        created_at?: string
      }
      Update: {
        id?: string
        product_id?: string
        storage_path?: string
        alt_text?: string
        is_primary?: boolean
        display_order?: number
        created_at?: string
      }
      Relationships: [{"foreignKeyName":"product_images_product_id_fkey","columns":["product_id"],"isOneToOne":false,"referencedRelation":"products","referencedColumns":["id"]}]
    }
    products: {
      Row: {
        id: string
        design_id: string
        slug: string
        name: string
        name_marathi: string | null
        description: string
        category_id: string
        metal_type: string
        availability_status: string
        is_featured: boolean
        is_new_arrival: boolean
        publication_status: string
        published_at: string | null
        created_at: string
        updated_at: string
      }
      Insert: {
        id?: string
        design_id: string
        slug: string
        name: string
        name_marathi?: string | null
        description?: string
        category_id: string
        metal_type: string
        availability_status?: string
        is_featured?: boolean
        is_new_arrival?: boolean
        publication_status?: string
        published_at?: string | null
        created_at?: string
        updated_at?: string
      }
      Update: {
        id?: string
        design_id?: string
        slug?: string
        name?: string
        name_marathi?: string | null
        description?: string
        category_id?: string
        metal_type?: string
        availability_status?: string
        is_featured?: boolean
        is_new_arrival?: boolean
        publication_status?: string
        published_at?: string | null
        created_at?: string
        updated_at?: string
      }
      Relationships: [{"foreignKeyName":"products_category_id_fkey","columns":["category_id"],"isOneToOne":false,"referencedRelation":"categories","referencedColumns":["id"]}]
    }
    store_settings: {
      Row: {
        id: number
        store_name: string
        store_name_marathi: string | null
        logo_url: string | null
        phone_number: string | null
        whatsapp_number: string | null
        address: string | null
        google_maps_url: string | null
        opening_date: string | null
        business_hours: string | null
        updated_at: string
      }
      Insert: {
        id?: number
        store_name: string
        store_name_marathi?: string | null
        logo_url?: string | null
        phone_number?: string | null
        whatsapp_number?: string | null
        address?: string | null
        google_maps_url?: string | null
        opening_date?: string | null
        business_hours?: string | null
        updated_at?: string
      }
      Update: {
        id?: number
        store_name?: string
        store_name_marathi?: string | null
        logo_url?: string | null
        phone_number?: string | null
        whatsapp_number?: string | null
        address?: string | null
        google_maps_url?: string | null
        opening_date?: string | null
        business_hours?: string | null
        updated_at?: string
      }
      Relationships: []
    }
  }
  Views: Record<never, never>
  Functions: Record<never, never>
  Enums: Record<never, never>
  CompositeTypes: Record<never, never>
} }

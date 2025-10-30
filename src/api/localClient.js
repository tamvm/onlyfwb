import { supabase, supabaseHelpers } from './supabaseClient';

// Local client that mimics Base44 SDK structure using Supabase
export const localClient = {
  // Authentication
  auth: {
    async me() {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!user) throw new Error('Not authenticated');

      // Get profile data
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError) {
        // If profile doesn't exist, create it
        const newProfile = {
          id: user.id,
          email: user.email,
          role: 'model'
        };

        const { data: createdProfile, error: createError } = await supabase
          .from('profiles')
          .insert(newProfile)
          .select()
          .single();

        if (createError) throw createError;
        return { ...user, ...createdProfile };
      }

      return { ...user, ...profile };
    },

    async logout() {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      window.location.href = '/login';
    },

    async updateMe(data) {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!user) throw new Error('Not authenticated');

      // Update auth user if email or password change
      if (data.email || data.password) {
        const { error: authError } = await supabase.auth.updateUser({
          email: data.email,
          password: data.password
        });
        if (authError) throw authError;
      }

      // Update profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .update(data)
        .eq('id', user.id)
        .select()
        .single();

      if (profileError) throw profileError;
      return profile;
    }
  },

  // Entities
  entities: {
    // Models
    Model: {
      list: (orderBy) => supabaseHelpers.list('models', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('models', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('models', data),
      update: (id, data) => supabaseHelpers.update('models', id, data),
      delete: (id) => supabaseHelpers.delete('models', id)
    },

    // Agency
    Agency: {
      list: (orderBy) => supabaseHelpers.list('agencies', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('agencies', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('agencies', data),
      update: (id, data) => supabaseHelpers.update('agencies', id, data),
      delete: (id) => supabaseHelpers.delete('agencies', id)
    },

    // Agency Membership
    AgencyMembership: {
      list: (orderBy) => supabaseHelpers.list('agency_memberships', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('agency_memberships', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('agency_memberships', data),
      update: (id, data) => supabaseHelpers.update('agency_memberships', id, data),
      delete: (id) => supabaseHelpers.delete('agency_memberships', id)
    },

    // Notes
    Note: {
      list: (orderBy) => supabaseHelpers.list('notes', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('notes', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('notes', data),
      update: (id, data) => supabaseHelpers.update('notes', id, data),
      delete: (id) => supabaseHelpers.delete('notes', id)
    },

    // Notifications
    Notification: {
      list: (orderBy) => supabaseHelpers.list('notifications', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('notifications', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('notifications', data),
      update: (id, data) => supabaseHelpers.update('notifications', id, data),
      delete: (id) => supabaseHelpers.delete('notifications', id)
    },

    // Schedule Items
    ScheduleItem: {
      list: (orderBy) => supabaseHelpers.list('schedule_items', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('schedule_items', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('schedule_items', data),
      update: (id, data) => supabaseHelpers.update('schedule_items', id, data),
      delete: (id) => supabaseHelpers.delete('schedule_items', id)
    },

    // Documents
    Document: {
      list: (orderBy) => supabaseHelpers.list('documents', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('documents', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('documents', data),
      update: (id, data) => supabaseHelpers.update('documents', id, data),
      delete: (id) => supabaseHelpers.delete('documents', id)
    },

    // Resources
    Resource: {
      list: (orderBy) => supabaseHelpers.list('resources', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('resources', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('resources', data),
      update: (id, data) => supabaseHelpers.update('resources', id, data),
      delete: (id) => supabaseHelpers.delete('resources', id)
    },

    // Viral Videos
    ViralVideo: {
      list: (orderBy) => supabaseHelpers.list('viral_videos', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('viral_videos', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('viral_videos', data),
      update: (id, data) => supabaseHelpers.update('viral_videos', id, data),
      delete: (id) => supabaseHelpers.delete('viral_videos', id)
    },

    // External Connections
    ExternalConnection: {
      list: (orderBy) => supabaseHelpers.list('external_connections', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('external_connections', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('external_connections', data),
      update: (id, data) => supabaseHelpers.update('external_connections', id, data),
      delete: (id) => supabaseHelpers.delete('external_connections', id)
    },

    // Weekly Metrics
    MetricsWeekly: {
      list: (orderBy) => supabaseHelpers.list('metrics_weekly', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('metrics_weekly', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('metrics_weekly', data),
      update: (id, data) => supabaseHelpers.update('metrics_weekly', id, data),
      delete: (id) => supabaseHelpers.delete('metrics_weekly', id)
    },

    // Invoices
    Invoice: {
      list: (orderBy) => supabaseHelpers.list('invoices', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('invoices', filters, orderBy, limit),
      create: (data) => supabaseHelpers.create('invoices', data),
      update: (id, data) => supabaseHelpers.update('invoices', id, data),
      delete: (id) => supabaseHelpers.delete('invoices', id)
    },

    // Users (for admin functionality)
    User: {
      list: (orderBy) => supabaseHelpers.list('profiles', orderBy),
      filter: (filters, orderBy, limit) => supabaseHelpers.filter('profiles', filters, orderBy, limit),
      create: async (data) => {
        // Create auth user first, then profile
        const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
          email: data.email,
          password: data.password || 'temppassword123',
          email_confirm: true
        });

        if (authError) throw authError;

        const profileData = {
          id: authUser.user.id,
          email: data.email,
          role: data.role || 'model',
          is_active: data.is_active !== undefined ? data.is_active : true
        };

        return supabaseHelpers.create('profiles', profileData);
      },
      update: (id, data) => supabaseHelpers.update('profiles', id, data),
      delete: (id) => supabaseHelpers.delete('profiles', id)
    }
  },

  // Mock integrations for local development
  integrations: {
    Core: {
      async UploadFile({ file }) {
        // For local development, we'll use Supabase storage
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `uploads/${fileName}`;

        const { data, error } = await supabase.storage
          .from('uploads')
          .upload(filePath, file);

        if (error) throw error;

        const { data: { publicUrl } } = supabase.storage
          .from('uploads')
          .getPublicUrl(filePath);

        return { file_url: publicUrl };
      },

      async SendEmail({ to, subject, body }) {
        // Mock email sending for local development
        console.log('Mock Email Send:', { to, subject, body });
        return { success: true, message: 'Email sent (mocked in local development)' };
      },

      async InvokeLLM({ prompt, model = 'gpt-3.5-turbo' }) {
        // Mock LLM for local development
        console.log('Mock LLM Call:', { prompt, model });
        return { response: 'This is a mocked LLM response for local development.' };
      },

      async GenerateImage({ prompt }) {
        // Mock image generation
        console.log('Mock Image Generation:', { prompt });
        return { image_url: 'https://via.placeholder.com/400x400?text=Generated+Image' };
      },

      async ExtractDataFromUploadedFile({ file_url }) {
        // Mock data extraction
        console.log('Mock Data Extraction:', { file_url });
        return { extracted_data: { mock: true, content: 'Extracted content' } };
      },

      async CreateFileSignedUrl({ file_path }) {
        // For Supabase storage
        const { data, error } = await supabase.storage
          .from('uploads')
          .createSignedUrl(file_path, 3600); // 1 hour expiry

        if (error) throw error;
        return { signed_url: data.signedUrl };
      },

      async UploadPrivateFile({ file }) {
        // Similar to UploadFile but private
        return this.UploadFile({ file });
      }
    }
  }
};
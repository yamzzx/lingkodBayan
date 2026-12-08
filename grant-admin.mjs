import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
const userId = process.argv[2] || process.env.SUPABASE_ADMIN_USER_ID

if (!url || !secretKey || !userId) {
  console.error(
    'Set SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY), then provide the user ID: node grant-admin.mjs USER_ID',
  )
  process.exit(1)
}

if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
  console.error('The user ID must be a valid UUID.')
  process.exit(1)
}

const supabase = createClient(url, secretKey)

const { data: currentUser, error: lookupError } = await supabase.auth.admin.getUserById(userId)

if (lookupError || !currentUser.user) {
  console.error(`Could not find the user: ${lookupError?.message ?? 'User not found.'}`)
  process.exitCode = 1
} else {
  const { data, error } = await supabase.auth.admin.updateUserById(userId, {
    app_metadata: { ...currentUser.user.app_metadata, role: 'admin' },
  })

  if (error) {
    console.error(`Could not grant admin access: ${error.message}`)
    process.exitCode = 1
  } else {
    console.log('Administrator access granted to:', data.user.email)
  }
}

import { useEffect, useState } from 'react'
import './App.css'
import { apiRequest } from './lib/api'

const Icon = ({ name, size = 20 }) => {
  const icons = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    money: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 12h.01M8 12h.01"/>',
    event: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h8M8 18h5"/>',
    megaphone: '<path d="m3 11 16-7v16L3 13v-2Z"/><path d="M11 15v5H7l-2-6"/>',
    survey: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6a5.5 5.5 0 0 0 1-8.8Z"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/>',
    campus: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6M8 10h8"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icons[name] }} />
}

const categories = [
  ['event', 'Event Staffing', 'Festivals, expos & events'],
  ['megaphone', 'Marketing', 'Brand & promo campaigns'],
  ['survey', 'Surveys', 'Research & field work'],
  ['heart', 'NGO & Social', 'Make a local impact'],
  ['briefcase', 'Business Support', 'Help local businesses'],
  ['campus', 'Campus Gigs', 'Opportunities on campus'],
]

const faqs = [
  ['Who can join CampusGig?', 'CampusGig is for currently enrolled college students and verified local providers.'],
  ['Do I need experience to apply?', 'No. Many gigs are beginner-friendly and list the skills you need upfront.'],
  ['How do I verify my student account?', 'Upload a valid college ID and follow the verification steps in your profile.'],
  ['How do I get paid?', 'Payment details are shown before you apply, and completed gigs are tracked in your dashboard.'],
]

const gigImages = [
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=85',
]

const normalizeCategory = (category = '') => category.toLowerCase().replace(/[^a-z0-9]/g, '')

let razorpayScriptPromise
const loadRazorpayCheckout = () => {
  if (window.Razorpay) return Promise.resolve()
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => resolve()
      script.onerror = () => {
        razorpayScriptPromise = null
        reject(new Error('Could not load Razorpay Checkout'))
      }
      document.body.appendChild(script)
    })
  }
  return razorpayScriptPromise
}

const formatJob = (job) => {
  const place = [job.location?.address, job.location?.city].filter(Boolean).join(', ')
  const date = job.workDate
    ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(job.workDate))
    : ''
  const hours = [job.startTime, job.endTime].filter(Boolean).join('–')
  const provider = job.providerId
  return {
    ...job,
    company: provider?.businessName || provider?.name || 'Local provider',
    place: place || provider?.city || 'Location to be confirmed',
    hours: [date, hours].filter(Boolean).join(' · ') || 'Date to be confirmed',
    pay: `₹${Number(job.paymentAmount || 0).toLocaleString('en-IN')}`,
    image: gigImages[(job.category?.length || 0) % gigImages.length],
    description: job.description || 'Details will be shared by the provider.',
  }
}

function App() {
  const [openFaq, setOpenFaq] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [location, setLocation] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [selectedGig, setSelectedGig] = useState(null)
  const [gigDetailError, setGigDetailError] = useState('')
  const [authModal, setAuthModal] = useState(null)
  const [toast, setToast] = useState('')
  const [jobs, setJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [jobsError, setJobsError] = useState('')
  const [token, setToken] = useState(() => window.localStorage.getItem('campusgig-token') || '')
  const [user, setUser] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem('campusgig-user') || 'null') } catch { return null }
  })
  const [applications, setApplications] = useState([])
  const [accountError, setAccountError] = useState('')
  const [authSubmitting, setAuthSubmitting] = useState(false)
  const [authError, setAuthError] = useState('')
  const [resetEmail, setResetEmail] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [studentProfile, setStudentProfile] = useState(null)
  const [studentStatus, setStudentStatus] = useState(null)
  const [colleges, setColleges] = useState([])
  const [profileFormOpen, setProfileFormOpen] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [providerProfile, setProviderProfile] = useState(null)
  const [accountTab, setAccountTab] = useState('applications')
  const [accountItems, setAccountItems] = useState([])
  const [accountTabLoading, setAccountTabLoading] = useState(false)
  const [accountTabError, setAccountTabError] = useState('')
  const [postJobOpen, setPostJobOpen] = useState(false)
  const [postJobSubmitting, setPostJobSubmitting] = useState(false)
  const [editingJob, setEditingJob] = useState(null)
  const [providerProfileOpen, setProviderProfileOpen] = useState(false)
  const [providerDocumentsOpen, setProviderDocumentsOpen] = useState(false)
  const [providerFormError, setProviderFormError] = useState('')
  const [workflowModal, setWorkflowModal] = useState(null)
  const [workflowSubmitting, setWorkflowSubmitting] = useState(false)
  const [adminCreateProviderOpen, setAdminCreateProviderOpen] = useState(false)

  const loadJobs = async () => {
    setJobsLoading(true)
    setJobsError('')
    try {
      const data = await apiRequest('/jobs')
      setJobs(data.jobs || [])
    } catch (error) {
      setJobsError(error.message)
    } finally {
      setJobsLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    apiRequest('/jobs')
      .then((data) => {
        if (!cancelled) setJobs(data.jobs || [])
      })
      .catch((error) => {
        if (!cancelled) setJobsError(error.message)
      })
      .finally(() => {
        if (!cancelled) setJobsLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!token || !user) return
    const loadAccount = async () => {
      setAccountError('')
      setProfileError('')
      try {
        if (user.role === 'STUDENT') {
          setAccountTab('applications')
          const [profileResult, statusResult, collegesResult] = await Promise.allSettled([
            apiRequest('/get-profile', { token }),
            apiRequest('/check-status', { token }),
            apiRequest('/colleges'),
          ])
          if (profileResult.status === 'fulfilled') setStudentProfile(profileResult.value.student)
          if (statusResult.status === 'fulfilled') setStudentStatus(statusResult.value)
          if (collegesResult.status === 'fulfilled') setColleges(collegesResult.value.colleges || [])
          const failures = [profileResult, statusResult, collegesResult]
            .filter((result) => result.status === 'rejected' && result.reason?.status !== 400)
          if (failures.length) setProfileError(failures.map((failure) => failure.reason.message).join(' · '))
          setApplications([])
          if (statusResult.status === 'fulfilled' && statusResult.value.isEligible) {
            const data = await apiRequest('/applications/my', { token })
            setApplications(data.applications || [])
            setAccountItems(data.applications || [])
          } else {
            setAccountItems([])
          }
        } else if (user.role === 'PROVIDER') {
          setAccountTab('jobs')
          const [jobsResult, profileResult] = await Promise.allSettled([
            apiRequest('/provider/jobs', { token }),
            apiRequest('/get-provider-profile', { token }),
          ])
          if (jobsResult.status === 'fulfilled') {
            setApplications(jobsResult.value.jobs || [])
            setAccountItems(jobsResult.value.jobs || [])
          }
          if (profileResult.status === 'fulfilled') setProviderProfile(profileResult.value.provider)
          const failures = [jobsResult, profileResult].filter((result) => result.status === 'rejected')
          if (failures.length) setAccountError(failures.map((failure) => failure.reason.message).join(' · '))
        } else if (user.role === 'ADMIN') {
          setAccountTab('verifications')
          const data = await apiRequest('/get-pending-provider', { token })
          setAccountItems(data.providers || [])
        }
      } catch (error) {
        setAccountError(error.message)
      }
    }
    loadAccount()
  }, [token, user])

  const handleStudentProfileSubmit = async (event) => {
    event.preventDefault()
    setProfileError('')
    const form = new FormData(event.currentTarget)
    try {
      const data = await apiRequest('/create-profile', {
        method: 'POST',
        token,
        body: JSON.stringify({
          enrollmentNumber: String(form.get('enrollmentNumber')).trim(),
          collegeId: String(form.get('collegeId')),
          course: String(form.get('course')).trim(),
          branch: String(form.get('branch')).trim(),
          currentYear: Number(form.get('currentYear')),
          expectedGraduationDate: String(form.get('expectedGraduationDate')),
          collegeIdDocument: String(form.get('collegeIdDocument')).trim(),
          skills: String(form.get('skills')).split(',').map((skill) => skill.trim()).filter(Boolean),
        }),
      })
      setStudentProfile(data.student)
      setStudentStatus({ isEligible: false, verificationStatus: 'PENDING', enrollmentStatus: 'CURRENT' })
      setProfileFormOpen(false)
      showToast(data.message || 'Student profile submitted for verification')
    } catch (error) {
      setProfileError(error.message)
    }
  }

  const handleStudentProfileUpdate = async (event) => {
    event.preventDefault()
    setProfileError('')
    const form = new FormData(event.currentTarget)
    try {
      await apiRequest('/update-profile', {
        method: 'PUT',
        token,
        body: JSON.stringify({
          course: String(form.get('course')).trim(),
          branch: String(form.get('branch')).trim(),
          currentYear: Number(form.get('currentYear')),
          skills: String(form.get('skills')).split(',').map((skill) => skill.trim()).filter(Boolean),
          preferredWorkRadius: Number(form.get('preferredWorkRadius')),
        }),
      })
      setStudentProfile((profile) => ({
        ...profile,
        course: String(form.get('course')).trim(),
        branch: String(form.get('branch')).trim(),
        currentYear: Number(form.get('currentYear')),
        skills: String(form.get('skills')).split(',').map((skill) => skill.trim()).filter(Boolean),
        preferredWorkRadius: Number(form.get('preferredWorkRadius')),
      }))
      setProfileFormOpen(false)
      showToast('Student profile updated')
    } catch (error) {
      setProfileError(error.message)
    }
  }

  const handleProviderProfileSubmit = async (event) => {
    event.preventDefault()
    setProviderFormError('')
    const form = new FormData(event.currentTarget)
    try {
      const data = await apiRequest('/update-provider-profile', {
        method: 'PUT',
        token,
        body: JSON.stringify({
          name: String(form.get('name')).trim(),
          businessName: String(form.get('businessName')).trim(),
          description: String(form.get('description')).trim(),
          phone: String(form.get('phone')).trim(),
          address: String(form.get('address')).trim(),
          city: String(form.get('city')).trim(),
          state: String(form.get('state')).trim(),
          pincode: String(form.get('pincode')).trim(),
        }),
      })
      setProviderProfile(data.provider)
      setProviderProfileOpen(false)
      showToast(data.message || 'Provider profile updated')
    } catch (error) {
      setProviderFormError(error.message)
    }
  }

  const handleProviderDocumentsSubmit = async (event) => {
    event.preventDefault()
    setProviderFormError('')
    const form = new FormData(event.currentTarget)
    try {
      const data = await apiRequest('/submit-documents', {
        method: 'POST',
        token,
        body: JSON.stringify({
          documents: [{
            documentType: String(form.get('documentType')),
            documentUrl: String(form.get('documentUrl')).trim(),
          }],
        }),
      })
      setProviderProfile(data.provider)
      setProviderDocumentsOpen(false)
      showToast(data.message || 'Verification documents submitted')
    } catch (error) {
      setProviderFormError(error.message)
    }
  }

  const loadAccountTab = async (tab) => {
      setAccountTab(tab)
      setAccountTabError('')
      if (tab === 'applications' || tab === 'jobs') {
        setAccountItems(applications)
        return
      }
      if (tab === 'applicants') {
        setAccountItems([])
        return
      }
      setAccountTabLoading(true)
      const studentEndpoints = {
        assignments: ['/assignments/my', 'assignments'],
        attendance: ['/attendance/my', 'attendance'],
        earnings: ['/payments/my', 'payments'],
        disputes: ['/disputes/my', 'disputes'],
        notifications: ['/notifications/my', 'notifications'],
      }
      const providerEndpoints = {
        applicants: [null, 'applications'],
        assignments: ['/assignments/provider', 'assignments'],
        attendance: ['/attendance/provider', 'attendance'],
        payments: ['/payments/provider', 'payments'],
        disputes: ['/disputes/my', 'disputes'],
        notifications: ['/notifications/my', 'notifications'],
      }
      const adminEndpoints = {
        verifications: ['/get-pending-provider', 'providers'],
        providers: ['/admin/providers', 'providers'],
        disputes: ['/disputes', 'disputes'],
      }
      try {
        const endpoints = user.role === 'ADMIN' ? adminEndpoints : user.role === 'PROVIDER' ? providerEndpoints : studentEndpoints
        const [path, collection] = endpoints[tab] || []
        if (!path) return
        const data = await apiRequest(path, { token })
        setAccountItems(data[collection] || [])
      } catch (error) {
        setAccountTabError(error.message)
        setAccountItems([])
      } finally {
        setAccountTabLoading(false)
      }
    }

  const viewApplicants = async (job) => {
      setAccountTab('applicants')
      setAccountTabLoading(true)
      setAccountTabError('')
      try {
        const data = await apiRequest(`/jobs/${job._id}/applications`, { token })
        setAccountItems(data.applications || [])
      } catch (error) {
        setAccountTabError(error.message)
        setAccountItems([])
      } finally {
        setAccountTabLoading(false)
      }
    }

  const updateApplication = async (applicationId, status) => {
      setAccountTabError('')
      try {
        const data = await apiRequest(`/applications/${applicationId}/status`, {
          method: 'PATCH',
          token,
          body: JSON.stringify({ status }),
        })
        setAccountItems((current) => current.map((item) => item._id === applicationId ? { ...item, status } : item))
        showToast(data.message || `Application ${status.toLowerCase()}`)
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

  const withdrawApplication = async (applicationId) => {
      setAccountTabError('')
      try {
        await apiRequest(`/applications/${applicationId}/withdraw`, { method: 'PATCH', token })
        setAccountItems((current) => current.map((item) => item._id === applicationId ? { ...item, status: 'WITHDRAWN' } : item))
        setApplications((current) => current.map((item) => item._id === applicationId ? { ...item, status: 'WITHDRAWN' } : item))
        showToast('Application withdrawn')
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

  const updateProviderJob = async (job, action) => {
      setAccountTabError('')
      try {
        const endpoint = action === 'publish' ? `/jobs/${job._id}/publish` : `/jobs/${job._id}/cancel`
        const data = await apiRequest(endpoint, { method: 'PATCH', token })
        setAccountItems((current) => current.map((item) => item._id === job._id ? data.job : item))
        setApplications((current) => current.map((item) => item._id === job._id ? data.job : item))
        await loadJobs()
        showToast(data.message || `Gig ${action}ed`)
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

  const updateAssignment = async (assignment, action) => {
      setAccountTabError('')
      try {
        const data = await apiRequest(`/assignments/${assignment._id}/${action}`, { method: 'PATCH', token })
        setAccountItems((current) => current.map((item) => item._id === assignment._id ? { ...item, status: data.assignment?.status || item.status } : item))
        showToast(data.message || `Assignment ${action}ed`)
        await loadAccountTab('assignments')
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

  const handlePostJob = async (event) => {
      event.preventDefault()
      setPostJobSubmitting(true)
      setAccountTabError('')
      const form = new FormData(event.currentTarget)
      let draftJob = null
      try {
        const jobDetails = {
          title: String(form.get('title')).trim(),
          description: String(form.get('description')).trim(),
          category: String(form.get('category')),
          paymentAmount: Number(form.get('paymentAmount')),
          paymentType: String(form.get('paymentType')),
          location: {
            address: String(form.get('address')).trim(),
            city: String(form.get('city')).trim(),
            state: String(form.get('state')).trim(),
            pincode: String(form.get('pincode')).trim(),
          },
          latitude: Number(form.get('latitude')),
          longitude: Number(form.get('longitude')),
          workDate: String(form.get('workDate')),
          startTime: String(form.get('startTime')),
          endTime: String(form.get('endTime')),
          requiredStudents: Number(form.get('requiredStudents')),
        }
        if (editingJob) {
          const result = await apiRequest(`/jobs/${editingJob._id}`, {
            method: 'PATCH',
            token,
            body: JSON.stringify(jobDetails),
          })
          draftJob = result.job
          setApplications((current) => current.map((job) => job._id === draftJob._id ? draftJob : job))
          setAccountItems((current) => current.map((job) => job._id === draftJob._id ? draftJob : job))
          setEditingJob(null)
          setPostJobOpen(false)
          showToast(result.message || 'Draft gig updated')
          return
        }
        const result = await apiRequest('/jobs', {
          method: 'POST',
          token,
          body: JSON.stringify(jobDetails),
        })
        draftJob = result.job
        const published = await apiRequest(`/jobs/${result.job._id}/publish`, { method: 'PATCH', token })
        setApplications((current) => [published.job, ...current])
        setAccountItems((current) => [published.job, ...current])
        await loadJobs()
        setPostJobOpen(false)
        showToast(published.message || 'Gig published')
      } catch (error) {
        setAccountTabError(draftJob ? `${error.message}. Your gig was saved as a draft and remains in Manage jobs.` : error.message)
        if (draftJob) {
          setApplications((current) => [draftJob, ...current])
          setAccountItems((current) => [draftJob, ...current])
        }
      } finally {
        setPostJobSubmitting(false)
      }
    }

  const handleCreateProvider = async (event) => {
      event.preventDefault()
      setAccountTabError('')
      const form = new FormData(event.currentTarget)
      try {
        const data = await apiRequest('/admin/providers', {
          method: 'POST',
          token,
          body: JSON.stringify({
            username: String(form.get('username')).trim(),
            email: String(form.get('email')).trim(),
            phone: String(form.get('phone')).trim(),
            providerType: String(form.get('providerType')),
            name: String(form.get('name')).trim(),
            businessName: String(form.get('businessName')).trim(),
            description: String(form.get('description')).trim(),
            address: String(form.get('address')).trim(),
            city: String(form.get('city')).trim(),
            state: String(form.get('state')).trim(),
            pincode: String(form.get('pincode')).trim(),
          }),
        })
        setAdminCreateProviderOpen(false)
        showToast(data.message || 'Provider account created')
        await loadAccountTab('providers')
      } catch (error) {
        setAccountTabError(error.message)
      }
  }

  const markNotificationRead = async (notificationId) => {
      try {
        await apiRequest(`/notifications/${notificationId}/read`, { method: 'PATCH', token })
        setAccountItems((current) => current.map((item) => item._id === notificationId ? { ...item, isRead: true } : item))
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

    const markAllNotificationsRead = async () => {
      setAccountTabError('')
      try {
        const data = await apiRequest('/notifications/read-all', { method: 'PATCH', token })
        setAccountItems((current) => current.map((item) => ({ ...item, isRead: true })))
        showToast(data.message || 'All notifications marked as read')
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

    const submitWorkflow = async (event) => {
      event.preventDefault()
      setWorkflowSubmitting(true)
      setAccountTabError('')
      const form = new FormData(event.currentTarget)
      try {
        if (workflowModal?.type === 'dispute') {
          const data = await apiRequest('/disputes', {
            method: 'POST',
            token,
            body: JSON.stringify({
              assignmentId: workflowModal.assignment._id,
              category: String(form.get('category')),
              subject: String(form.get('subject')).trim(),
              description: String(form.get('description')).trim(),
              ...(String(form.get('paymentId')).trim() ? { paymentId: String(form.get('paymentId')).trim() } : {}),
            }),
          })
          showToast(data.message || 'Dispute submitted')
        } else if (workflowModal?.type === 'rating') {
          const data = await apiRequest('/ratings', {
            method: 'POST',
            token,
            body: JSON.stringify({
              assignmentId: workflowModal.assignment._id,
              rating: Number(form.get('rating')),
              comment: String(form.get('comment')).trim(),
            }),
          })
          showToast(data.message || 'Rating submitted')
        } else {
          const status = String(form.get('status'))
          const data = await apiRequest(`/disputes/${workflowModal.dispute._id}/resolve`, {
            method: 'PATCH',
            token,
            body: JSON.stringify({
              status,
              adminRemarks: String(form.get('adminRemarks')).trim(),
            }),
          })
          showToast(data.message || `Dispute ${status.toLowerCase()}`)
        }
        setWorkflowModal(null)
        if (accountTab === 'disputes') await loadAccountTab('disputes')
      } catch (error) {
        setAccountTabError(error.message)
      } finally {
        setWorkflowSubmitting(false)
      }
    }

    const viewAssignmentRatings = async (assignment) => {
      setAccountTabError('')
      try {
        const data = await apiRequest(`/ratings/assignment/${assignment._id}`, { token })
        setWorkflowModal({
          type: 'ratings',
          assignment,
          ratings: data.ratings || [],
        })
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

    const viewAssignmentDetails = async (assignment) => {
      setAccountTabError('')
      try {
        const data = await apiRequest(`/assignments/${assignment._id}`, { token })
        setWorkflowModal({ type: 'assignment-details', assignment: data.assignment })
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

    const startPayment = async (assignment) => {
      setAccountTabError('')
      try {
        const orderData = await apiRequest('/payments/create-order', {
          method: 'POST',
          token,
          body: JSON.stringify({ assignmentId: assignment._id }),
        })
        if (!orderData.razorpay) {
          throw new Error(orderData.message || 'A payment order could not be created for this assignment')
        }
        await loadRazorpayCheckout()
        const options = {
          key: orderData.razorpay?.key,
          order_id: orderData.razorpay?.orderId,
          amount: orderData.razorpay?.amount,
          currency: orderData.razorpay?.currency,
          name: 'CampusGig',
          description: assignment.jobId?.title || 'Student gig payment',
          handler: async (payment) => {
            try {
              const result = await apiRequest('/payments/verify', {
                method: 'POST',
                token,
                body: JSON.stringify(payment),
              })
              showToast(result.message || 'Payment completed')
              await loadAccountTab('payments')
            } catch (error) {
              setAccountTabError(error.message)
            }
          },
          modal: {
            ondismiss: () => setAccountTabError('Payment checkout was closed before completion.'),
          },
          theme: { color: '#5953d8' },
        }
        if (!options.key || !options.order_id || typeof window.Razorpay !== 'function') {
          throw new Error('Razorpay checkout is not configured correctly')
        }
        const checkout = new window.Razorpay(options)
        checkout.on('payment.failed', (response) => {
          setAccountTabError(response.error?.description || 'Payment failed. Please try again.')
        })
        checkout.open()
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

    const reviewProvider = async (provider, approve) => {
      const reason = approve ? '' : window.prompt('Enter a reason for rejecting this provider:')
      if (!approve && !reason?.trim()) return
      try {
        if (approve) {
          await apiRequest(`/approve-provider/${provider._id}`, { method: 'POST', token })
        } else {
          await apiRequest(`/reject-provider/${provider._id}`, {
            method: 'POST',
            token,
            body: JSON.stringify({ reason }),
          })
        }
        setAccountItems((current) => current.filter((item) => item._id !== provider._id))
        showToast(approve ? 'Provider verified' : 'Provider rejected')
      } catch (error) {
        setAccountTabError(error.message)
      }
    }

  const updateAttendance = async (attendance, action) => {
      setAccountTabError('')
      try {
        if (action === 'check-in') {
          await apiRequest('/attendance/check-in', {
            method: 'POST',
            token,
            body: JSON.stringify({ assignmentId: attendance._id }),
          })
        } else if (action === 'check-out') {
          await apiRequest(`/attendance/${attendance._id}/check-out`, { method: 'PATCH', token })
        } else {
          await apiRequest(`/attendance/${attendance._id}/verify`, {
            method: 'PATCH',
            token,
            body: JSON.stringify({ status: 'VERIFIED' }),
          })
        }
        showToast(action === 'verify' ? 'Attendance verified' : `Attendance ${action} recorded`)
        await loadAccountTab('attendance')
      } catch (error) {
        setAccountTabError(error.message)
      }
    }
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setSelectedGig(null)
        setAuthModal(null)
        setWorkflowModal(null)
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  const formattedJobs = jobs.map(formatJob)
  const filteredGigs = formattedJobs.filter((gig) => {
    const matchesCategory = activeCategory === 'All' || normalizeCategory(gig.category) === normalizeCategory(activeCategory)
    const matchesKeyword = !keyword || `${gig.title} ${gig.company} ${gig.category}`.toLowerCase().includes(keyword.toLowerCase())
    const matchesLocation = !location || gig.place.toLowerCase().includes(location.toLowerCase())
    return matchesCategory && matchesKeyword && matchesLocation
  })
  const accountTabs = user?.role === 'ADMIN'
    ? [['verifications', 'Provider verifications'], ['providers', 'All providers'], ['disputes', 'Disputes']]
    : user?.role === 'PROVIDER'
      ? [['jobs', 'Manage jobs'], ['applicants', 'Applicants'], ['assignments', 'Assignments'], ['attendance', 'Attendance'], ['payments', 'Payments'], ['disputes', 'Disputes'], ['notifications', 'Notifications']]
      : [['applications', 'Applications'], ['assignments', 'Assignments'], ['attendance', 'Attendance'], ['earnings', 'Earnings'], ['disputes', 'Disputes'], ['notifications', 'Notifications']]
  const getItemTitle = (item) => {
    if (accountTab === 'jobs') return item.title || 'Gig'
    if (accountTab === 'verifications') return item.businessName || item.name || 'Provider'
    if (accountTab === 'providers') return item.businessName || item.name || item.userId?.username || 'Provider'
    if (accountTab === 'applicants') return item.studentId?.userId?.username || item.studentId?.username || 'Student application'
    if (accountTab === 'notifications') return item.title || item.message || 'Notification'
    if (accountTab === 'disputes') return item.subject || item.assignmentId?.jobId?.title || 'Dispute'
    return item.jobId?.title || (accountTab === 'attendance' ? 'Attendance record' : accountTab === 'payments' || accountTab === 'earnings' ? 'Payment' : 'Assignment')
  }
  const getItemStatus = (item) => item.status || item.paymentStatus || item.verificationStatus || (item.isRead ? 'READ' : 'UNREAD')

  const showToast = (message) => {
    setToast({ message, type: 'success' })
    window.setTimeout(() => setToast(''), 3000)
  }

  const openGig = async (gig) => {
    setSelectedGig(gig)
    setGigDetailError('')
    try {
      const data = await apiRequest(`/jobs/${gig._id}`)
      setSelectedGig((current) => current?._id === gig._id ? formatJob(data.job) : current)
    } catch (error) {
      setGigDetailError(error.message)
    }
  }

  const applyForGig = async (gig) => {
    if (!token || !user) {
      setSelectedGig(null)
      setAuthError('Sign in with your student account to apply.')
      setAuthModal('signin')
      return
    }
    if (user.role !== 'STUDENT') {
      setAuthError('Only student accounts can apply to gigs.')
      return
    }
    try {
      const data = await apiRequest(`/jobs/${gig._id}/apply`, {
        method: 'POST',
        token,
        body: JSON.stringify({}),
      })
      setApplications((current) => [data.application, ...current])
      setAccountItems((current) => [data.application, ...current])
      setSelectedGig(null)
      showToast(data.message || `Application sent for ${gig.title}`)
    } catch (error) {
      setToast({ message: error.message, type: 'error' })
      window.setTimeout(() => setToast(''), 5000)
    }
  }

  const handleAuthSubmit = async (event) => {
    event.preventDefault()
    setAuthSubmitting(true)
    setAuthError('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') || '').trim().toLowerCase()
    const password = String(form.get('password') || '')
    try {
      if (authModal === 'forgot') {
        const result = await apiRequest('/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        })
        setResetEmail(email)
        setAuthModal('verify-otp')
        showToast(result.message || 'If the account exists, an OTP will be sent')
        return
      }
      if (authModal === 'verify-otp') {
        const result = await apiRequest('/verify-otp', {
          method: 'POST',
          body: JSON.stringify({
            email: String(form.get('email')).trim(),
            otp: String(form.get('otp')).trim(),
          }),
        })
        setResetEmail(String(form.get('email')).trim())
        setResetToken(result.resetToken)
        setAuthModal('reset-password')
        setAuthError('')
        return
      }
      if (authModal === 'reset-password') {
        const result = await apiRequest('/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            resetToken,
            newPassword: String(form.get('newPassword')),
            confirmPassword: String(form.get('confirmPassword')),
          }),
        })
        setAuthModal('signin')
        setAuthError('')
        showToast(result.message || 'Password reset. Please sign in.')
        return
      }
      let accountToken = token
      let accountUser = user
      if (authModal !== 'signin') {
        const role = authModal === 'provider' ? 'PROVIDER' : 'STUDENT'
        await apiRequest('/signup', {
          method: 'POST',
          body: JSON.stringify({
            username: String(form.get('name') || '').trim(),
            email,
            password,
            phone: String(form.get('phone') || '').trim(),
            role,
          }),
        })
      }
      const signedIn = await apiRequest('/signin', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      accountToken = signedIn.token
      accountUser = signedIn.user
      if (authModal === 'provider') {
        await apiRequest('/provider/profile', {
          method: 'POST',
          token: accountToken,
          body: JSON.stringify({
            providerType: String(form.get('providerType')),
            name: String(form.get('name') || '').trim(),
            businessName: String(form.get('businessName') || '').trim(),
            description: String(form.get('description') || '').trim(),
            email,
            phone: String(form.get('phone') || '').trim(),
            address: String(form.get('address') || '').trim(),
            city: String(form.get('city') || '').trim(),
            state: String(form.get('state') || '').trim(),
            pincode: String(form.get('pincode') || '').trim(),
          }),
        })
      }
      window.localStorage.setItem('campusgig-token', accountToken)
      window.localStorage.setItem('campusgig-user', JSON.stringify(accountUser))
      setToken(accountToken)
      setUser(accountUser)
      setAuthModal(null)
      setAuthError('')
      showToast(authModal === 'signin' ? 'Signed in successfully' : 'Account created successfully')
    } catch (error) {
      setAuthError(error.message)
    } finally {
      setAuthSubmitting(false)
    }
  }

  const signOut = async () => {
    let signedOutRemotely = true
    try {
      await apiRequest('/logout', { method: 'POST', token })
    } catch {
      signedOutRemotely = false
    }
    window.localStorage.removeItem('campusgig-token')
    window.localStorage.removeItem('campusgig-user')
    setToken('')
    setUser(null)
    setApplications([])
    setStudentProfile(null)
    setStudentStatus(null)
    setProviderProfile(null)
    if (signedOutRemotely) showToast('You have been signed out')
    else {
      setToast({ message: 'Signed out on this device; server session could not be cleared', type: 'error' })
      window.setTimeout(() => setToast(''), 5000)
    }
  }

  return (
    <div className="app">
      <header className="nav-wrap">
        <nav className="nav">
          <a className="brand" href="#top"><span className="brand-mark"><span /></span>CampusGig</a>
          <button className="menu-button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? '×' : '☰'}</button>
          <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
            <a href="#categories" onClick={() => setMenuOpen(false)}>Explore gigs</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#stories" onClick={() => setMenuOpen(false)}>Student stories</a>
          </div>
          <div className="nav-actions">
            {user ? <><button className="text-button" onClick={() => document.getElementById('account')?.scrollIntoView({ behavior: 'smooth' })}>{user.username}</button><button className="primary-button small" onClick={signOut}>Sign out</button></> : <><button className="text-button" onClick={() => { setAuthError(''); setAuthModal('signin') }}>Sign in</button><button className="primary-button small" onClick={() => { setAuthError(''); setAuthModal('join') }}>Join CampusGig</button></>}
          </div>
        </nav>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow"><span>✦</span> The local gig marketplace for students</div>
            <h1>Find Local Gigs.<br />Earn While You Study.</h1>
            <p className="hero-lead">Discover flexible, short-term jobs near your campus. Build real-world experience and earn on your own schedule.</p>
            <form className="search-box" onSubmit={(e) => { e.preventDefault(); document.getElementById('gigs')?.scrollIntoView({ behavior: 'smooth' }) }}>
              <label><Icon name="search" /><input aria-label="Job title or keyword" placeholder="Job title or keyword" value={keyword} onChange={(e) => setKeyword(e.target.value)} /></label>
              <label><Icon name="pin" /><input aria-label="Location" placeholder="Varanasi" value={location} onChange={(e) => setLocation(e.target.value)} /></label>
              <button type="submit">Explore Jobs <Icon name="arrow" /></button>
            </form>
            <button className="provider-link" onClick={() => setAuthModal('provider')}>Hiring students? Become a provider <Icon name="arrow" /></button>
          </div>
          <div className="hero-visual">
            <img src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1100&q=88" alt="College students working together at a campus event" />
            <div className="floating-badge"><Icon name="shield" /><span><strong>Student-only platform</strong></span></div>
            <div className="verified-card"><span className="verified-icon"><Icon name="shield" size={18} /></span><span><strong>Verified opportunities</strong><small>Built for college students</small></span></div>
          </div>
        </section>

        <section className="trust-strip">
          <div><span className="trust-icon"><Icon name="shield" /></span><span><strong>Verified student community</strong><small>College ID verification</small></span></div>
          <div><span className="trust-icon"><Icon name="calendar" /></span><span><strong>Work on your schedule</strong><small>Short, flexible shifts</small></span></div>
          <div><span className="trust-icon"><Icon name="money" /></span><span><strong>Clear pay, upfront</strong><small>Know what you'll earn before applying</small></span></div>
        </section>

        <section className="content-section" id="categories">
          <div className="section-heading"><div><p className="kicker">Find your fit</p><h2>Explore popular categories</h2><p>From weekend events to campus projects, find work that fits your interests.</p></div><button className="outline-link" onClick={() => { setActiveCategory('All'); setKeyword(''); setLocation(''); document.getElementById('gigs')?.scrollIntoView({ behavior: 'smooth' }) }}>View all jobs <Icon name="arrow" /></button></div>
          <div className="category-grid">
            {categories.map(([icon, title, subtitle]) => <button className={`category-card ${activeCategory === title ? 'active' : ''}`} key={title} onClick={() => { setActiveCategory(title); document.getElementById('gigs')?.scrollIntoView({ behavior: 'smooth' }) }}><span className="category-icon"><Icon name={icon} size={24} /></span><strong>{title}</strong><small>{subtitle}</small></button>)}
          </div>
        </section>

        <section className="content-section gigs-section" id="gigs">
          <div className="section-heading"><div><p className="kicker">Open opportunities</p><h2>{activeCategory === 'All' ? 'Featured local gigs' : activeCategory}</h2><p>{filteredGigs.length} student-friendly {filteredGigs.length === 1 ? 'gig' : 'gigs'} near you.</p></div>{activeCategory !== 'All' && <button className="outline-link" onClick={() => setActiveCategory('All')}>Clear filter <Icon name="close" size={15} /></button>}</div>
          {jobsLoading ? <div className="empty-state" role="status"><h3>Finding local gigs…</h3><p>Loading the latest published opportunities.</p></div> : jobsError ? <div className="empty-state" role="alert"><h3>We couldn’t load gigs</h3><p>{jobsError}</p><button className="primary-button" onClick={loadJobs}>Try again</button></div> : filteredGigs.length ? <div className="gig-grid">
            {filteredGigs.map((gig) => <article className="gig-card" key={gig._id}><div className="gig-image"><img src={gig.image} alt={`${gig.category} opportunity`} /><span>{gig.category}</span></div><div className="gig-body"><h3>{gig.title}</h3><p className="company">{gig.company}</p><div className="gig-meta"><span><Icon name="pin" size={15} />{gig.place}</span><span><Icon name="calendar" size={15} />{gig.hours}</span></div><div className="gig-footer"><strong>{gig.pay} <small>/ {gig.paymentType?.toLowerCase() || 'gig'}</small></strong><button className="gig-link" onClick={() => openGig(gig)}>View gig <Icon name="arrow" size={16} /></button></div></div></article>)}
          </div> : <div className="empty-state"><h3>{jobs.length ? 'No gigs match this search' : 'No published gigs yet'}</h3><p>{jobs.length ? 'Try another keyword or location.' : 'Check back soon for new opportunities near you.'}</p>{jobs.length > 0 && <button className="primary-button" onClick={() => { setKeyword(''); setLocation(''); setActiveCategory('All') }}>Clear search</button>}</div>}
        </section>

        {user && <section className="content-section account-section" id="account">
          <div className="section-heading"><div><p className="kicker">Your CampusGig</p><h2>{user.role === 'ADMIN' ? 'Admin workspace' : user.role === 'PROVIDER' ? 'Provider workspace' : 'My applications'}</h2><p>{user.role === 'ADMIN' ? 'Review provider verification requests.' : user.role === 'PROVIDER' ? 'Keep track of your opportunities and account.' : 'Track your applications in one place.'}</p></div></div>
          {accountError && <div className="account-error" role="alert">{accountError}</div>}
          {profileError && <div className="account-error" role="alert">{profileError}</div>}
          {user.role === 'STUDENT' ? <>
            <div className="account-card"><strong>{applications.length}</strong><span>Applications submitted</span></div>
            <div className="account-card profile-status"><div><strong>{studentStatus?.verificationStatus || studentProfile?.verificationStatus || 'PROFILE REQUIRED'}</strong><span>{studentStatus?.isEligible ? 'Your account is eligible to apply.' : 'College ID verification is required before you can apply.'}</span></div><button className="primary-button" onClick={() => setProfileFormOpen((open) => !open)}>{profileFormOpen ? 'Close profile form' : studentProfile ? 'Edit student profile' : 'Complete student profile'}</button></div>
            {profileFormOpen && !studentProfile && <form className="profile-form" onSubmit={handleStudentProfileSubmit}>
              <label>Verified college<select name="collegeId" required defaultValue=""><option value="" disabled>Select your college</option>{colleges.map((college) => <option key={college._id} value={college._id}>{college.name} · {college.city}</option>)}</select></label>
              {!colleges.length && <p className="account-note">No verified colleges are available yet. Contact support to have your college added.</p>}
              <label>Enrollment number<input name="enrollmentNumber" required /></label>
              <div className="form-row"><label>Course<input name="course" required placeholder="e.g. B.Com" /></label><label>Branch<input name="branch" required placeholder="e.g. Finance" /></label><label>Current year<select name="currentYear" required defaultValue="1"><option value="1">Year 1</option><option value="2">Year 2</option><option value="3">Year 3</option><option value="4">Year 4</option></select></label></div>
              <label>Expected graduation date<input name="expectedGraduationDate" type="date" required /></label>
              <label>College ID document URL<input name="collegeIdDocument" type="url" required placeholder="https://…" /><small>Upload your college ID to a secure location and paste its link. The document will be reviewed by an administrator.</small></label>
              <label>Skills (comma separated)<input name="skills" placeholder="Communication, event support" /></label>
              <button className="primary-button" type="submit" disabled={!colleges.length}>Submit for verification</button>
            </form>}
            {profileFormOpen && studentProfile && <form className="profile-form" onSubmit={handleStudentProfileUpdate}>
              <h3>Update your student profile</h3>
              <div className="form-row"><label>Course<input name="course" required defaultValue={studentProfile.course || ''} /></label><label>Branch<input name="branch" required defaultValue={studentProfile.branch || ''} /></label><label>Current year<select name="currentYear" required defaultValue={studentProfile.currentYear || 1}><option value="1">Year 1</option><option value="2">Year 2</option><option value="3">Year 3</option><option value="4">Year 4</option></select></label></div>
              <label>Skills (comma separated)<input name="skills" defaultValue={(studentProfile.skills || []).join(', ')} /></label>
              <label>Preferred work radius (km)<input name="preferredWorkRadius" type="number" min="1" max="20" step="1" required defaultValue={studentProfile.preferredWorkRadius || 5} /></label>
              <button className="primary-button" type="submit">Save profile</button>
            </form>}
          </> : user.role === 'ADMIN' ? <div className="account-card"><strong>{accountItems.length}</strong><span>{accountTab === 'providers' ? 'Registered providers' : accountTab === 'disputes' ? 'Disputes requiring review' : 'Provider verification requests awaiting review'}</span></div> :           <div className="account-card provider-summary"><div><strong>{applications.length}</strong><span>Your gigs</span></div><p className="account-note">Provider verification status: {providerProfile?.verificationStatus || 'PENDING'}. {providerProfile?.isApproved ? 'You can publish and manage gigs.' : 'Submit verification documents and wait for approval before publishing gigs.'}{providerProfile?.rejectionReason ? ` Review note: ${providerProfile.rejectionReason}` : ''}</p><button className="primary-button" disabled={!providerProfile?.isApproved} onClick={() => { if (postJobOpen) setEditingJob(null); setPostJobOpen((open) => !open) }}>{postJobOpen ? 'Close job form' : 'Post a gig'}</button><button type="button" className="outline-link" onClick={() => { setProviderFormError(''); setProviderProfileOpen((open) => !open) }}>{providerProfileOpen ? 'Close profile' : 'Edit profile'}</button>{providerProfile?.verificationStatus !== 'VERIFIED' && <button type="button" className="outline-link" onClick={() => { setProviderFormError(''); setProviderDocumentsOpen((open) => !open) }}>{providerDocumentsOpen ? 'Close document form' : 'Submit verification documents'}</button>}</div>}
          {providerProfileOpen && user.role === 'PROVIDER' && providerProfile && <form className="profile-form" onSubmit={handleProviderProfileSubmit}>
            <h3>Provider profile</h3>
            <div className="form-row"><label>Contact name<input name="name" required defaultValue={providerProfile.name || ''} /></label><label>Business name<input name="businessName" defaultValue={providerProfile.businessName || ''} /></label><label>Phone<input name="phone" required defaultValue={providerProfile.phone || ''} /></label></div>
            <label>Description<input name="description" defaultValue={providerProfile.description || ''} /></label>
            <div className="form-row"><label>Address<input name="address" required defaultValue={providerProfile.address || ''} /></label><label>City<input name="city" required defaultValue={providerProfile.city || ''} /></label><label>State<input name="state" required defaultValue={providerProfile.state || ''} /></label><label>PIN code<input name="pincode" required defaultValue={providerProfile.pincode || ''} /></label></div>
            {providerFormError && <p className="form-error" role="alert">{providerFormError}</p>}
            <button className="primary-button" type="submit">Save provider profile</button>
          </form>}
          {providerDocumentsOpen && user.role === 'PROVIDER' && <form className="profile-form" onSubmit={handleProviderDocumentsSubmit}>
            <h3>Submit verification documents</h3>
            <label>Document type<select name="documentType" required defaultValue="BUSINESS_LICENSE"><option value="AADHAAR">Aadhaar</option><option value="PAN">PAN</option><option value="BUSINESS_LICENSE">Business license</option><option value="GST_CERTIFICATE">GST certificate</option><option value="OTHER">Other</option></select></label>
            <label>Secure document URL<input name="documentUrl" type="url" required placeholder="https://…" /></label>
            {providerFormError && <p className="form-error" role="alert">{providerFormError}</p>}
            <button className="primary-button" type="submit">Submit documents for review</button>
          </form>}
          {postJobOpen && user.role === 'PROVIDER' && <form className="profile-form" onSubmit={handlePostJob}>
            <h3>Post a local gig</h3>
            <label>Job title<input name="title" required maxLength="120" placeholder="e.g. Weekend event assistant" defaultValue={editingJob?.title || ''} /></label>
            <label>Description<textarea name="description" required rows="4" placeholder="Describe the work and expectations" defaultValue={editingJob?.description || ''} /></label>
            <div className="form-row"><label>Category<select name="category" required defaultValue={editingJob?.category || ''}><option value="" disabled>Choose a category</option>{categories.map(([, category]) => <option key={category} value={category}>{category}</option>)}</select></label><label>Payment type<select name="paymentType" required defaultValue={editingJob?.paymentType || 'FIXED'}><option value="FIXED">Fixed</option><option value="HOURLY">Hourly</option><option value="DAILY">Daily</option></select></label><label>Pay per student (₹)<input name="paymentAmount" type="number" min="1" step="1" required defaultValue={editingJob?.paymentAmount || ''} /></label></div>
            <div className="form-row"><label>Address<input name="address" required defaultValue={editingJob?.location?.address || ''} /></label><label>City<input name="city" required defaultValue={editingJob?.location?.city || ''} /></label><label>State<input name="state" required defaultValue={editingJob?.location?.state || ''} /></label><label>PIN code<input name="pincode" required inputMode="numeric" defaultValue={editingJob?.location?.pincode || ''} /></label></div>
            <p className="account-note">Add the job location coordinates so students can find nearby opportunities.</p>
            <div className="form-row"><label>Latitude<input name="latitude" type="number" min="-90" max="90" step="any" required defaultValue={editingJob?.latitude ?? ''} /></label><label>Longitude<input name="longitude" type="number" min="-180" max="180" step="any" required defaultValue={editingJob?.longitude ?? ''} /></label></div>
            <div className="form-row"><label>Work date<input name="workDate" type="date" min={new Date().toISOString().slice(0, 10)} required defaultValue={editingJob?.workDate ? new Date(editingJob.workDate).toISOString().slice(0, 10) : ''} /></label><label>Start time<input name="startTime" type="time" required defaultValue={editingJob?.startTime || ''} /></label><label>End time<input name="endTime" type="time" required defaultValue={editingJob?.endTime || ''} /></label><label>Students required<input name="requiredStudents" type="number" min="1" step="1" required defaultValue={editingJob?.requiredStudents || 1} /></label></div>
            <button className="primary-button" type="submit" disabled={postJobSubmitting}>{postJobSubmitting ? 'Saving…' : editingJob ? 'Save draft changes' : 'Create and publish gig'}</button>
            {editingJob && <button className="outline-link" type="button" onClick={() => { setEditingJob(null); setPostJobOpen(false) }}>Cancel edit</button>}
          </form>}
          {user.role === 'ADMIN' && <div className="admin-provider-tools"><button className="primary-button" type="button" onClick={() => setAdminCreateProviderOpen((open) => !open)}>{adminCreateProviderOpen ? 'Close provider form' : 'Create provider account'}</button>{adminCreateProviderOpen && <form className="profile-form" onSubmit={handleCreateProvider}>
            <h3>Register a provider</h3>
            <div className="form-row"><label>Account username<input name="username" required /></label><label>Email<input name="email" type="email" required /></label><label>Phone<input name="phone" type="tel" required /></label></div>
            <div className="form-row"><label>Provider type<select name="providerType" required defaultValue="BUSINESS"><option value="BUSINESS">Business</option><option value="INDIVIDUAL">Individual</option></select></label><label>Contact name<input name="name" required /></label><label>Business name<input name="businessName" required /></label></div>
            <label>Description<input name="description" /></label>
            <div className="form-row"><label>Address<input name="address" required /></label><label>City<input name="city" required /></label><label>State<input name="state" required /></label><label>PIN code<input name="pincode" required /></label></div>
            <p className="account-note">The provider can set their password using the forgot-password flow after the account is created.</p>
            <button className="primary-button" type="submit">Create provider account</button>
          </form>}</div>}
          <div className="account-tabs" role="tablist" aria-label="Account sections">
            {accountTabs.map(([tab, label]) => <button key={tab} type="button" role="tab" aria-selected={accountTab === tab} className={accountTab === tab ? 'active' : ''} onClick={() => loadAccountTab(tab)}>{label}</button>)}
          </div>
          {accountTabError && <div className="account-error" role="alert">{accountTabError}</div>}
          {accountTab === 'notifications' && accountItems.some((item) => !item.isRead) && <button className="outline-link mark-all-read" type="button" onClick={markAllNotificationsRead}>Mark all as read</button>}
          {accountTabLoading ? <div className="empty-state" role="status"><h3>Loading {accountTab}…</h3></div> : accountItems.length ? <div className="application-list account-list">{accountItems.map((item) => <div className="account-list-item" key={item._id}>
            <span><strong>{getItemTitle(item)}</strong><small>{accountTab === 'disputes' ? `${item.category} · ${item.assignmentId?.jobId?.title || 'Assignment'}${item.adminRemarks ? ` · ${item.adminRemarks}` : ''}` : accountTab === 'providers' ? `${item.userId?.email || item.email || ''} · ${item.city || ''}` : accountTab === 'attendance' ? `${item.jobId?.title || 'Gig'} · ${item.attendanceDate ? new Date(item.attendanceDate).toLocaleDateString() : ''}${item.totalHours ? ` · ${item.totalHours} hours` : ''}` : item.jobId?.location?.city || item.providerId?.businessName || item.studentId?.course || item.userId?.email || item.message || item.appliedAt && new Date(item.appliedAt).toLocaleDateString()}</small></span>
            <b className={`status-${String(getItemStatus(item)).toLowerCase()}`}>{getItemStatus(item)}</b>
            <span className="account-item-actions">
              {accountTab === 'assignments' && <button type="button" onClick={() => viewAssignmentDetails(item)}>Details</button>}
              {accountTab === 'jobs' && <>{item.status === 'DRAFT' && <><button type="button" onClick={() => updateProviderJob(item, 'publish')}>Publish</button><button type="button" onClick={() => { setEditingJob(item); setPostJobOpen(true) }}>Edit draft</button></>}{item.status === 'PUBLISHED' && <><button type="button" onClick={() => viewApplicants(item)}>View applicants</button><button type="button" onClick={() => updateProviderJob(item, 'cancel')}>Cancel</button></>}</>}
              {accountTab === 'applicants' && item.status === 'PENDING' && <><button type="button" onClick={() => updateApplication(item._id, 'ACCEPTED')}>Select</button><button type="button" onClick={() => updateApplication(item._id, 'REJECTED')}>Reject</button></>}
              {accountTab === 'applications' && item.status === 'PENDING' && <button type="button" onClick={() => withdrawApplication(item._id)}>Withdraw</button>}
              {accountTab === 'assignments' && user.role === 'PROVIDER' && item.status === 'ASSIGNED' && <><button type="button" onClick={() => updateAssignment(item, 'start')}>Start work</button><button type="button" onClick={() => updateAssignment(item, 'cancel')}>Cancel assignment</button></>}
              {accountTab === 'assignments' && user.role === 'PROVIDER' && item.status === 'IN_PROGRESS' && <button type="button" onClick={() => updateAssignment(item, 'complete')}>Complete</button>}
              {accountTab === 'assignments' && item.status === 'COMPLETED' && <><button type="button" onClick={() => viewAssignmentRatings(item)}>View ratings</button><button type="button" onClick={() => setWorkflowModal({ type: 'dispute', assignment: item })}>Raise dispute</button></>}
              {accountTab === 'assignments' && item.status === 'COMPLETED' && <button type="button" onClick={() => setWorkflowModal({ type: 'rating', assignment: item })}>Rate this gig</button>}
              {accountTab === 'assignments' && user.role === 'PROVIDER' && item.status === 'COMPLETED' && item.jobId?.paymentType === 'FIXED' && <button type="button" onClick={() => startPayment(item)}>Pay student</button>}
              {accountTab === 'assignments' && user.role === 'PROVIDER' && item.status === 'COMPLETED' && item.jobId?.paymentType !== 'FIXED' && <small className="account-note">Payments for hourly and daily gigs require verified attendance and aren’t available yet.</small>}
              {accountTab === 'assignments' && user.role === 'STUDENT' && item.status === 'IN_PROGRESS' && <button type="button" onClick={() => updateAttendance(item, 'check-in')}>Check in</button>}
              {accountTab === 'attendance' && user.role === 'STUDENT' && item.checkInAt && !item.checkOutAt && <button type="button" onClick={() => updateAttendance(item, 'check-out')}>Check out</button>}
              {accountTab === 'attendance' && user.role === 'PROVIDER' && item.checkOutAt && item.verificationStatus === 'PENDING' && <button type="button" onClick={() => updateAttendance(item, 'verify')}>Verify attendance</button>}
              {accountTab === 'notifications' && !item.isRead && <button type="button" onClick={() => markNotificationRead(item._id)}>Mark read</button>}
              {accountTab === 'verifications' && <><button type="button" onClick={() => reviewProvider(item, true)}>Approve</button><button type="button" onClick={() => reviewProvider(item, false)}>Reject</button></>}
              {accountTab === 'disputes' && user.role === 'ADMIN' && ['OPEN', 'UNDER_REVIEW'].includes(item.status) && <><button type="button" onClick={() => setWorkflowModal({ type: 'resolve-dispute', dispute: item })}>Resolve</button><button type="button" onClick={() => setWorkflowModal({ type: 'reject-dispute', dispute: item })}>Reject</button></>}
            </span>
          </div>)}</div> : <div className="empty-state account-empty"><h3>No {accountTab} to show</h3><p>Your latest {accountTab} will appear here.</p></div>}
        </section>}

        <section className="how-section" id="how-it-works">
          <div className="how-heading"><p className="kicker">How it works</p><h2>From campus to your first gig</h2><p>Get set up once, then choose the work that fits your schedule.</p></div>
          <div className="steps">
            <div className="step"><span>STEP 01</span><div className="step-number">1</div><h3>Create your profile</h3><p>Add your college, interests and skills.</p></div>
            <div className="step"><span>STEP 02</span><div className="step-number">2</div><h3>Verify your college ID</h3><p>Confirm that you're a currently enrolled student.</p></div>
            <div className="step"><span>STEP 03</span><div className="step-number">3</div><h3>Apply and earn</h3><p>Pick a gig, complete the shift and track your payment.</p></div>
          </div>
        </section>

        <section className="audience-section">
          <article className="audience-card student-card">
            <div><p className="kicker">For students</p><h2>Make time for what matters</h2><p>Work around lectures, build practical skills, and see exactly what each gig pays.</p></div>
            <button onClick={() => setAuthModal('join')}>Join as a student <Icon name="arrow" /></button>
          </article>
          <article className="audience-card provider-card">
            <div><p className="kicker">For providers</p><h2>Build your event team</h2><p>Reach verified local students, manage applicants and keep attendance in one place.</p></div>
            <button onClick={() => setAuthModal('provider')}>Become a provider <Icon name="arrow" /></button>
          </article>
        </section>

        <section className="community-section" id="stories">
          <div className="community-heading"><p className="kicker">Community stories</p><h2>What students and providers say</h2><p>Illustrative testimonials for the CampusGig prototype.</p></div>
          <div className="story-grid">
            <figure><blockquote>“I could finally find work that fit around lectures.”</blockquote><figcaption><span>AS</span><div><strong>Aanya Sharma</strong><small>Student</small></div></figcaption></figure>
            <figure><blockquote>“We staffed a weekend event with a local team.”</blockquote><figcaption><span>RS</span><div><strong>Riya Singh</strong><small>Event organizer</small></div></figcaption></figure>
          </div>
        </section>

        <section className="faq-section" id="faq">
          <div className="faq-heading"><p className="kicker">Good to know</p><h2>Frequently asked questions</h2><p>Answers to common questions about finding and posting gigs.</p></div>
          <div className="faq-list">
            {faqs.map(([question, answer], index) => <div className={`faq-item ${openFaq === index ? 'open' : ''}`} key={question}><button onClick={() => setOpenFaq(openFaq === index ? -1 : index)} aria-expanded={openFaq === index}><span>{question}</span><b>{openFaq === index ? '−' : '+'}</b></button>{openFaq === index && <p>{answer}</p>}</div>)}
            <a className="outline-link faq-link" href="#faq">View all questions <Icon name="arrow" /></a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand"><a className="brand" href="#"><span className="brand-mark"><span /></span>CampusGig</a><p>Local work for college students.<br />Great teams for local businesses.</p></div>
          <div><h2>Explore</h2><a href="#gigs">Explore Jobs</a><a href="#how-it-works">About Us</a><a href="#faq">FAQ</a></div>
          <div><h2>Support</h2><a href="mailto:support@campusgig.in">Contact Us</a><a href="mailto:support@campusgig.in?subject=Privacy%20Policy">Privacy Policy</a><a href="mailto:support@campusgig.in?subject=Terms%20and%20Conditions">Terms and Conditions</a></div>
          <div><h2>Account</h2><button onClick={() => { setAuthError(''); setAuthModal('signin') }}>Sign in</button><button onClick={() => { setAuthError(''); setAuthModal('join') }}>Join as a student</button><button onClick={() => { setAuthError(''); setAuthModal('provider') }}>For providers</button></div>
        </div>
        <p className="copyright">© 2026 CampusGig · Local gigs and accounts powered by the CampusGig API</p>
      </footer>

      {selectedGig && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setSelectedGig(null)}><section className="modal gig-modal" role="dialog" aria-modal="true" aria-labelledby="gig-modal-title"><button className="modal-close" aria-label="Close gig details" onClick={() => setSelectedGig(null)}><Icon name="close" /></button><img src={selectedGig.image} alt="" /><div className="modal-content"><p className="kicker">{selectedGig.category}</p><h2 id="gig-modal-title">{selectedGig.title}</h2><p className="modal-company">{selectedGig.company}</p><p className="modal-description">{selectedGig.description}</p><div className="modal-details"><span><Icon name="pin" size={17} />{selectedGig.place}</span><span><Icon name="clock" size={17} />{selectedGig.hours}</span><strong>{selectedGig.pay}</strong></div>{gigDetailError && <p className="form-error" role="alert">{gigDetailError}</p>}{authError && <p className="form-error" role="alert">{authError}</p>}<button className="primary-button modal-action" disabled={user?.role === 'STUDENT' && applications.some((application) => (application.jobId?._id || application.jobId) === selectedGig._id)} onClick={() => applyForGig(selectedGig)}>{user?.role === 'STUDENT' && applications.some((application) => (application.jobId?._id || application.jobId) === selectedGig._id) ? 'Application sent' : 'Apply for this gig'}</button></div></section></div>}

      {authModal && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setAuthModal(null)}><section className="modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title"><button className="modal-close" aria-label="Close" onClick={() => setAuthModal(null)}><Icon name="close" /></button><div className="auth-icon"><Icon name={authModal === 'provider' ? 'briefcase' : 'user'} size={24} /></div><p className="kicker">{authModal === 'provider' ? 'For local businesses' : 'CampusGig account'}</p><h2 id="auth-modal-title">{authModal === 'signin' ? 'Welcome back' : authModal === 'provider' ? 'Create a provider account' : authModal === 'forgot' ? 'Reset your password' : authModal === 'verify-otp' ? 'Enter your verification code' : authModal === 'reset-password' ? 'Choose a new password' : 'Join CampusGig'}</h2><p className="auth-lead">{authModal === 'provider' ? 'Create your account and submit your organization details for verification.' : authModal === 'forgot' ? 'We’ll send a one-time code if an account matches your email.' : authModal === 'verify-otp' ? 'Enter the six-digit code sent to your email address.' : authModal === 'reset-password' ? 'Choose a new password with at least eight characters.' : 'Create or access your CampusGig account.'}</p><form onSubmit={handleAuthSubmit}>
        {authModal === 'forgot' && <label>Email address<input required type="email" name="email" defaultValue={resetEmail} autoComplete="email" /></label>}
        {authModal === 'verify-otp' && <><label>Email address<input required type="email" name="email" defaultValue={resetEmail} autoComplete="email" /></label><label>One-time code<input required name="otp" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" autoComplete="one-time-code" /></label></>}
        {authModal === 'reset-password' && <><label>New password<input required type="password" name="newPassword" minLength="8" autoComplete="new-password" /></label><label>Confirm new password<input required type="password" name="confirmPassword" minLength="8" autoComplete="new-password" /></label></>}
        {['signin', 'join', 'provider'].includes(authModal) && <>
          {authModal !== 'signin' && <label>Full name<input required name="name" placeholder="Your name" autoComplete="name" /></label>}
          {authModal === 'provider' && <><label>Provider type<select name="providerType" required><option value="BUSINESS">Business or organization</option><option value="INDIVIDUAL">Individual</option></select></label><label>Business name<input name="businessName" required placeholder="Organization name (or your individual provider name)" /></label><label>About your organization<input name="description" placeholder="What kind of gigs do you offer?" /></label></>}
          <label>Email address<input required type="email" name="email" placeholder="you@example.com" autoComplete="email" /></label>
          {authModal !== 'signin' && <label>Phone number<input required type="tel" name="phone" placeholder="+91 98765 43210" autoComplete="tel" /></label>}
          {authModal === 'provider' && <><label>Street address<input required name="address" placeholder="Street and area" /></label><div className="form-row"><label>City<input required name="city" placeholder="City" /></label><label>State<input required name="state" placeholder="State" /></label><label>PIN code<input required name="pincode" inputMode="numeric" placeholder="PIN code" /></label></div></>}
          <label>Password<input required type="password" name="password" minLength="6" placeholder="Minimum 6 characters" autoComplete={authModal === 'signin' ? 'current-password' : 'new-password'} /></label>
        </>}
        {authError && <p className="form-error" role="alert">{authError}</p>}
        <button className="primary-button auth-submit" type="submit" disabled={authSubmitting}>{authSubmitting ? 'Please wait…' : authModal === 'signin' ? 'Sign in' : authModal === 'provider' ? 'Create provider account' : authModal === 'join' ? 'Create student account' : authModal === 'forgot' ? 'Send code' : authModal === 'verify-otp' ? 'Verify code' : 'Reset password'}</button>
      </form>{authModal === 'signin' ? <p className="auth-switch">New to CampusGig? <button onClick={() => { setAuthError(''); setAuthModal('join') }}>Join now</button> · <button onClick={() => { setAuthError(''); setAuthModal('forgot') }}>Forgot password?</button></p> : authModal === 'forgot' || authModal === 'verify-otp' || authModal === 'reset-password' ? <p className="auth-switch"><button onClick={() => { setAuthError(''); setAuthModal('signin') }}>Back to sign in</button></p> : <p className="auth-switch">Already have an account? <button onClick={() => { setAuthError(''); setAuthModal('signin') }}>Sign in</button></p>}</section></div>}

      {workflowModal && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setWorkflowModal(null)}><section className="modal auth-modal workflow-modal" role="dialog" aria-modal="true" aria-labelledby="workflow-title"><button className="modal-close" aria-label="Close" onClick={() => setWorkflowModal(null)}><Icon name="close" /></button>
        {workflowModal.type === 'ratings' ? <><p className="kicker">Assignment reviews</p><h2 id="workflow-title">{workflowModal.assignment.jobId?.title || 'Gig ratings'}</h2>{workflowModal.ratings.length ? <div className="rating-list">{workflowModal.ratings.map((rating) => <article key={rating._id}><strong>{rating.rating}/5</strong><p>{rating.comment || 'No written comment.'}</p><small>{rating.reviewerId?.username || 'CampusGig member'} · {rating.reviewerRole}</small></article>)}</div> : <p>No ratings have been submitted for this assignment yet.</p>}</> : workflowModal.type === 'assignment-details' ? <><p className="kicker">Assignment details</p><h2 id="workflow-title">{workflowModal.assignment.jobId?.title || 'Assignment'}</h2><div className="assignment-detail-list"><p><strong>Status</strong><span>{workflowModal.assignment.status}</span></p><p><strong>Provider</strong><span>{workflowModal.assignment.providerId?.businessName || workflowModal.assignment.providerId?.name || 'Provider'}</span></p><p><strong>Work date</strong><span>{workflowModal.assignment.jobId?.workDate ? new Date(workflowModal.assignment.jobId.workDate).toLocaleDateString() : 'Not set'}</span></p><p><strong>Location</strong><span>{workflowModal.assignment.jobId?.location?.address}, {workflowModal.assignment.jobId?.location?.city}</span></p><p><strong>Schedule</strong><span>{workflowModal.assignment.jobId?.startTime}–{workflowModal.assignment.jobId?.endTime}</span></p><p><strong>Pay</strong><span>₹{Number(workflowModal.assignment.jobId?.paymentAmount || 0).toLocaleString('en-IN')} · {workflowModal.assignment.jobId?.paymentType}</span></p></div></> : <><p className="kicker">{workflowModal.type === 'dispute' ? 'Get help with an assignment' : 'Admin dispute review'}</p><h2 id="workflow-title">{workflowModal.type === 'dispute' ? 'Raise a dispute' : workflowModal.type === 'rating' ? 'Rate this assignment' : workflowModal.type === 'reject-dispute' ? 'Reject dispute' : 'Resolve dispute'}</h2><p className="auth-lead">{workflowModal.type === 'dispute' ? workflowModal.assignment.jobId?.title || 'Assignment' : workflowModal.type === 'rating' ? workflowModal.assignment.jobId?.title || 'Assignment' : workflowModal.dispute.subject}</p>
          <form onSubmit={submitWorkflow}>
            {workflowModal.type === 'dispute' && <><label>Category<select name="category" required defaultValue="OTHER"><option value="PAYMENT">Payment</option><option value="ATTENDANCE">Attendance</option><option value="JOB">Job details</option><option value="CANCELLATION">Cancellation</option><option value="OTHER">Other</option></select></label><label>Subject<input name="subject" maxLength="150" required /></label><label>Description<textarea name="description" rows="4" maxLength="2000" required /></label><label>Payment ID (optional)<input name="paymentId" placeholder="Only include a payment associated with this assignment" /></label></>}
            {workflowModal.type === 'rating' && <><label>Rating<select name="rating" required defaultValue="5"><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Very poor</option></select></label><label>Comment<textarea name="comment" rows="4" maxLength="1000" placeholder="Share your experience (optional)" /></label></>}
            {workflowModal.type === 'resolve-dispute' && <input type="hidden" name="status" value="RESOLVED" />}
            {workflowModal.type === 'reject-dispute' && <input type="hidden" name="status" value="REJECTED" />}
            {workflowModal.type.startsWith('resolve-') || workflowModal.type.startsWith('reject-') ? <label>Admin remarks<textarea name="adminRemarks" rows="4" required /></label> : null}
            {workflowModal.type !== 'ratings' && workflowModal.type !== 'assignment-details' && <><div className="workflow-error" role="alert">{accountTabError}</div><button className="primary-button auth-submit" type="submit" disabled={workflowSubmitting}>{workflowSubmitting ? 'Submitting…' : workflowModal.type === 'dispute' ? 'Submit dispute' : workflowModal.type === 'rating' ? 'Submit rating' : 'Save decision'}</button></>}
          </form>
        </>}
      </section></div>}

      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : ''}`} role={toast.type === 'error' ? 'alert' : 'status'}><span>{toast.type === 'error' ? '!' : '✓'}</span>{toast.message}</div>}
    </div>
  )
}

export default App

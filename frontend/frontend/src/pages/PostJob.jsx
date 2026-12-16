import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import JobForm from '../components/JobForm'
import Page from '../components/Page'
import { useTitle } from '../lib/useTitle'

export default function PostJob() {
  useTitle('Post a job')
  const navigate = useNavigate()

  const handleSubmit = async (payload) => {
    const job = await api.createJob(payload)
    navigate(`/jobs/${job.id}`)
  }

  return (
    <Page narrow title="Post a job" subtitle="Describe the role and the skills you are looking for.">
      <JobForm submitLabel="Publish job" onSubmit={handleSubmit} onCancel={() => navigate(-1)} />
    </Page>
  )
}

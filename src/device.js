const getDeviceId = () => {
  let id = localStorage.getItem('memo_device_id')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('memo_device_id', id)
  }
  return id
}

export const DEVICE_ID = getDeviceId()

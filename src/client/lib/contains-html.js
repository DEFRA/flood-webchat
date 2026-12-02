export const containsHtml = text => {
  // Exclude simple bracketed email addresses from validation, not from the message sent.
  const validationText = text.replace(/<[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+>/gi, ' ')
  // Template contents are inert: scripts, event handlers and resources are not activated.
  const template = document.createElement('template')
  template.innerHTML = validationText
  return template.content.querySelector('*') !== null
}

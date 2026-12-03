import '../methods.mock'
import React from 'react'
import { userEvent } from '@testing-library/user-event'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import { RequestChat } from '../../../src/client/components/screens/request-chat'
import { useApp } from '../../../src/client/store/useApp'
import { useChatSdk } from '../../../src/client/store/useChatSdk'

jest.mock('@nice-devone/nice-cxone-chat-web-sdk', () => ({}))
jest.mock('../../../src/client/store/useApp')
jest.mock('../../../src/client/store/useChatSdk')

const mocks = {
  useApp: jest.mocked(useApp),
  useChatSdk: jest.mocked(useChatSdk)
}

describe('<RequestChat />', () => {
  afterAll(() => {
    jest.clearAllMocks()
  })

  it('should render the screen', () => {
    mocks.useApp.mockReturnValue({
      sdk: jest.fn()
    })

    mocks.useChatSdk.mockReturnValue({
      fetchCustomerId: jest.fn(),
      fetchThread: jest.fn()
    })

    render(
      <RequestChat onBack={jest.fn()} />
    )

    expect(screen.getByText('Your name and question')).toBeTruthy()
  })

  it('should contain link to privacy notice', () => {
    mocks.useApp.mockReturnValue({
      sdk: jest.fn()
    })

    mocks.useChatSdk.mockReturnValue({
      fetchCustomerId: jest.fn(),
      fetchThread: jest.fn()
    })

    render(
      <RequestChat onBack={jest.fn()} />
    )

    expect(screen.getByText('privacy notice')).toBeTruthy()
  })

  it('should show the error summary when no inputs have been filled', () => {
    mocks.useChatSdk.mockReturnValue({
      fetchCustomerId: jest.fn(),
      fetchThread: jest.fn()
    })

    const { container } = render(
      <RequestChat onBack={jest.fn()} />
    )

    const button = container.querySelector('form button')

    fireEvent.click(button)

    expect(screen.getByText('There is a problem')).toBeTruthy()
    expect(container.querySelector('.govuk-error-summary')).toBeTruthy()
    expect(container.querySelector('.govuk-error-summary__list')).toBeTruthy()
    expect(container.querySelectorAll('.govuk-error-summary__list li')[0].textContent).toEqual('Enter your name')
    expect(container.querySelectorAll('.govuk-error-summary__list li')[1].textContent).toEqual('Enter your question')
  })

  it('should update the question characters remaining hint text', () => {
    mocks.useChatSdk.mockReturnValue({
      fetchCustomerId: jest.fn(),
      fetchThread: jest.fn()
    })

    const { container } = render(
      <RequestChat onBack={jest.fn()} />
    )

    const hint = container.querySelector('.govuk-hint')
    const textarea = container.querySelector('textarea')

    expect(hint.textContent).toEqual('You have 500 characters remaining')

    fireEvent.change(textarea, { target: { value: 'input' } })

    expect(hint.textContent).toEqual('You have 495 characters remaining')
  })

  it('should show question length error', () => {
    mocks.useApp.mockReturnValue({
      sdk: jest.fn()
    })

    mocks.useChatSdk.mockReturnValue({
      fetchCustomerId: jest.fn(),
      fetchThread: () => ({
        setCustomField: jest.fn()
      })
    })

    const { container } = render(
      <RequestChat onBack={jest.fn()} />
    )

    const textarea = container.querySelector('textarea')
    const button = container.querySelector('form button')

    fireEvent.change(textarea, { target: { value: 'input'.repeat(101) } })
    fireEvent.click(button)

    expect(container.querySelectorAll('.govuk-error-summary__list li')[1].textContent).toEqual('Your question must be 500 characters or less')
    expect(container.querySelector('.govuk-hint').textContent).toEqual('You have 5 characters too many')
  })

  it('should focus the input when the error is clicked', () => {
    mocks.useApp.mockReturnValue({
      sdk: jest.fn()
    })

    mocks.useChatSdk.mockReturnValue({
      fetchCustomerId: jest.fn(),
      fetchThread: () => ({
        setCustomField: jest.fn()
      })
    })

    const { container } = render(
      <RequestChat />
    )

    const button = container.querySelector('form button')

    fireEvent.click(button)
    fireEvent.click(container.querySelector('a[data-key="name"]'))

    expect(container.querySelector('.govuk-error-summary')).toBeTruthy()
    expect(container.querySelector('input')).toHaveFocus()
  })

  it('should submit the message', async () => {
    mocks.useApp.mockReturnValue({
      sdk: ({
        getCustomer: jest.fn().mockReturnValue({
          setName: jest.fn()
        })
      }),
      setCustomerId: jest.fn(),
      setThreadId: jest.fn(),
      setThread: jest.fn(),
      setLiveRegionText: jest.fn()
    })

    mocks.useChatSdk.mockReturnValue({
      fetchCustomerId: jest.fn(),
      fetchThread: () => ({
        startChat: jest.fn,
        setCustomField: jest.fn()
      })
    })

    const { container } = render(
      <RequestChat onBack={jest.fn()} />
    )

    const input = container.querySelector('form input')
    const textarea = container.querySelector('form textarea')
    const button = container.querySelector('form button')

    const user = userEvent.setup()

    fireEvent.change(input, { target: { value: 'name' } })
    fireEvent.change(textarea, { target: { value: 'question' } })

    await user.click(button)

    expect(mocks.useApp().setCustomerId).toHaveBeenCalled()
    expect(mocks.useApp().setThreadId).toHaveBeenCalled()
    expect(mocks.useApp().setThread).toHaveBeenCalled()
  })

  it.each([
    ['name', '<img src="invalid" onerror="alert(\'XSS-05\')">', 'O\'Brien'],
    ['name', 'Name <', 'Anne-Marie'],
    ['name', 'Name >', 'Jos\u00e9'],
    ['name', '<Name', '\u674e'],
    ['question', '<img src="invalid" onerror="alert(\'XSS-05\')">', 'O\'Brien'],
    ['question', 'Contact <person@example.com>', 'O\'Brien'],
    ['question', '<style>body { display: none; }</style>', 'O\'Brien'],
    ['question', '<style>* { color: red !important; }</style>', 'O\'Brien'],
    ['question', '<div style="position:fixed;inset:0;background:red;z-index:999999">TEST</div>', 'O\'Brien'],
    ['question', '<link rel="stylesheet" href="/nonexistent-test.css">', 'O\'Brien']
  ])('rejects invalid %s input %s before contacting CXone and preserves both inputs', async (field, text, correctedName) => {
    const fetchCustomerId = jest.fn()
    const startChat = jest.fn()
    const setName = jest.fn()
    mocks.useApp.mockReturnValue({
      sdk: { getCustomer: () => ({ setName }) },
      setCustomerId: jest.fn(),
      setThreadId: jest.fn(),
      setThread: jest.fn(),
      setLiveRegionText: jest.fn()
    })
    mocks.useChatSdk.mockReturnValue({
      fetchCustomerId,
      fetchThread: () => ({ startChat, setCustomField: jest.fn() })
    })
    render(<RequestChat />)
    const name = screen.getByTestId('request-chat-user-name')
    const question = screen.getByTestId('request-chat-user-question')
    const input = field === 'name' ? name : question
    const correctedQuestion = 'Water is < 5 metres & rising. Contact person@example.com.'
    fireEvent.change(name, { target: { value: 'O\'Brien' } })
    fireEvent.change(question, { target: { value: correctedQuestion } })
    fireEvent.change(input, { target: { value: text } })

    await userEvent.click(screen.getByRole('button', { name: 'Request chat' }))

    expect(fetchCustomerId).not.toHaveBeenCalled()
    expect(startChat).not.toHaveBeenCalled()
    expect(setName).not.toHaveBeenCalled()
    expect(input).toHaveValue(text)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent(field === 'name'
      ? 'Remove either ‘<’ or ‘>’ from your name'
      : 'Remove either ‘<’ or ‘>’ from your question')

    fireEvent.change(input, { target: { value: field === 'name' ? correctedName : correctedQuestion } })
    await userEvent.click(screen.getByRole('button', { name: 'Request chat' }))

    expect(setName).toHaveBeenCalledWith(correctedName)
    expect(startChat).toHaveBeenCalledWith(correctedQuestion)
  })

  it('should make button unclickable after single click and show requesting on click', async () => {
    mocks.useApp.mockReturnValue({
      sdk: ({
        getCustomer: jest.fn().mockReturnValue({
          setName: jest.fn()
        })
      }),
      setCustomerId: jest.fn(),
      setThreadId: jest.fn(),
      setThread: jest.fn(),
      setLiveRegionText: jest.fn()
    })

    mocks.useChatSdk.mockReturnValue({
      fetchCustomerId: jest.fn(),
      fetchThread: () => ({
        startChat: jest.fn,
        setCustomField: jest.fn()
      })
    })

    const { container } = render(
      <RequestChat onBack={jest.fn()} />
    )

    const input = container.querySelector('form input')
    const textarea = container.querySelector('form textarea')
    const button = container.querySelector('form button')

    const user = userEvent.setup()

    fireEvent.change(input, { target: { value: 'name' } })
    fireEvent.change(textarea, { target: { value: 'question' } })

    await user.click(button)

    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button).toHaveTextContent('Requesting...')
  })
})

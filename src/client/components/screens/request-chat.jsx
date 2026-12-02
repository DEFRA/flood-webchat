import React, { useRef, useState, useEffect } from 'react'
import * as uuid from 'uuid'

import { classnames } from '../../lib/classnames.js'
import { containsHtml } from '../../lib/contains-html.js'
import { PanelHeader } from '../panel/panel-header.jsx'
import { useApp } from '../../store/useApp.js'
import { useChatSdk } from '../../store/useChatSdk.js'
import { ErrorSummary } from '../errorSummary/error-summary.jsx'

const QUESTION_MAX_LENGTH = 500

const validateName = name => {
  if (name.length === 0) {
    return 'Enter your name'
  }

  if (/[<>]/.test(name)) {
    return 'Enter your name without the characters < and >'
  }

  return null
}

const validateQuestion = question => {
  if (question.length === 0) {
    return 'Enter your question'
  }

  if (question.length > QUESTION_MAX_LENGTH) {
    return 'Your question must be 500 characters or less'
  }

  if (containsHtml(question)) {
    return 'Your question contains formatting we cannot accept. Remove the formatting and try again.'
  }

  return null
}

export function RequestChat ({ onPreChatScreen }) {
  const { sdk, setCustomerId, setThreadId, setThread, setLiveRegionText } = useApp()
  const { fetchCustomerId, fetchThread } = useChatSdk(sdk)
  const [errors, setErrors] = useState({})
  const [questionLength, setQuestionLength] = useState(0)
  const [isButtonDisabled, setButtonDisabled] = useState(false)

  const nameRef = useRef()
  const questionRef = useRef()

  const isQuestionLengthValid = QUESTION_MAX_LENGTH >= questionLength
  const questionLengthRemaining = QUESTION_MAX_LENGTH - questionLength
  const questionLengthExceeded = questionLength - QUESTION_MAX_LENGTH

  let questionHint = `You have ${questionLengthRemaining} characters remaining`

  if (!isQuestionLengthValid) {
    questionHint = `You have ${questionLengthExceeded} characters too many`
  }

  useEffect(() => {
    if (Object.keys(errors).length) {
      document.querySelector('.govuk-error-summary')?.focus()
    }
  }, [errors])

  const onQuestionChange = e => {
    setQuestionLength(e.target.value.length)
  }

  const buttonLabel = isButtonDisabled ? 'Requesting...' : 'Request chat'

  useEffect(() => {
    if (isButtonDisabled) {
      setLiveRegionText(buttonLabel)
    }
  }, [isButtonDisabled])

  const onRequestChat = async e => {
    e.preventDefault()

    if (isButtonDisabled) {
      return
    }

    const errs = {}
    const nameError = validateName(nameRef.current.value)
    const questionError = validateQuestion(questionRef.current.value)

    if (nameError) {
      errs.name = nameError
    }

    if (questionError) {
      errs.question = questionError
    }

    if (Object.keys(errs).length === 0) {
      try {
        setButtonDisabled(true)
        const threadId = uuid.v4()
        const customerId = await fetchCustomerId()
        const thread = await fetchThread(threadId)

        sdk.getCustomer().setName(nameRef.current.value)

        await thread.startChat(questionRef.current.value || 'Begin conversation')

        setCustomerId(customerId)
        setThreadId(threadId)
        setThread(thread)
        thread.setCustomField('threadid', threadId)
      } catch (err) {
        console.log('[Request chat Error]', err)
      }
    }

    setErrors(errs)
  }

  return (
    <>
      <PanelHeader />

      <div className='wc-body'>
        <div className='wc-content'>
          <a href='#' className='wc-back-link govuk-back-link' onClick={onPreChatScreen}>
            What you can use webchat for
          </a>

          <ErrorSummary errors={errors} />

          <h3 id='wc-subtitle' className='wc-heading' aria-live='polite'>
            Your name and question
          </h3>

          <form>
            <div className={classnames('wc-form-group', 'govuk-form-group', errors.name && 'govuk-form-group--error')}>
              <label className='wc-label govuk-label' htmlFor='wc-name'>
                Your name
              </label>
              {errors.name && (
                <p id='wc-name-error' className='govuk-error-message'>
                  <span className='govuk-visually-hidden'>Error:</span> {errors.name}
                </p>
              )}
              <input
                ref={nameRef}
                className={classnames('wc-input', 'govuk-input', errors.name && 'govuk-input--error')}
                id='wc-name'
                name='name'
                type='text'
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'wc-name-error' : undefined}
                data-testid='request-chat-user-name'
              />
            </div>

            <div className='wc-form-group govuk-character-count' data-module='govuk-character-count' data-maxlength='500'>
              <div className={classnames('govuk-form-group', errors.question && 'govuk-form-group--error')}>
                <label className='wc-label govuk-label' htmlFor='wc-question'>
                  Your question
                </label>
                {errors.question && (
                  <p id='wc-question-error' className='govuk-error-message'>
                    <span className='govuk-visually-hidden'>Error:</span>
                    {errors.question}
                  </p>
                )}
                <textarea
                  ref={questionRef}
                  id='wc-question'
                  name='question'
                  rows='5'
                  aria-invalid={errors.question ? true : undefined}
                  aria-describedby={errors.question ? 'wc-question-info wc-question-error' : 'wc-question-info'}
                  onChange={onQuestionChange}
                  className={classnames('wc-textarea', 'govuk-textarea', 'govuk-js-character-count', !isQuestionLengthValid || errors.question ? 'govuk-textarea--error' : '')}
                  data-testid='request-chat-user-question'
                />
                <div
                  id='wc-question-info'
                  className='wc-hint govuk-hint govuk-char-count__msg'
                  style={{ color: `${!isQuestionLengthValid ? '#d4351c' : ''}` }}
                  aria-hidden='true'
                >
                  {questionHint}
                </div>
                <div className='govuk-character-count__sr-status govuk-visually-hidden' aria-live='polite'>
                  {questionHint}
                </div>
              </div>
            </div>

            <div className='wc-inset-text govuk-inset-text'>
              By selecting 'Request chat' you agree to the terms of our{' '}
              <a href='https://check-for-flooding.service.gov.uk/privacy-notice' target='_blank' rel='noreferrer' className='govuk-link'>privacy notice</a>.
            </div>

            <button
              type='submit'
              className='wc-button govuk-button govuk-!-margin-top-1'
              data-module='govuk-button'
              onClick={onRequestChat}
              aria-disabled={isButtonDisabled}
            >
              {buttonLabel}
            </button>
          </form>
        </div>
      </div>
    </>
  )
}

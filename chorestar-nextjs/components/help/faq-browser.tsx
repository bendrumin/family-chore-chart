'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import { FAQ_DATA } from '@/lib/constants/faq'

const categories = [...new Set(FAQ_DATA.map(item => item.category))]

export function FAQBrowser() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const terms = query.trim().toLowerCase().split(/\s+/)
  const matches = FAQ_DATA.filter(item => {
    const text = [item.category, item.question, item.answer].join(' ').toLowerCase()
    return (category === 'All' || category === item.category) && terms.every(term => text.includes(term))
  })

  return (
    <div className="mb-8 text-gray-900 dark:text-white">
      <label className="relative block">
        <span className="sr-only">Search frequently asked questions</span>
        <Search className="absolute start-5 top-4 size-5 text-gray-500 dark:text-gray-400" aria-hidden />
        <input
          type="search"
          className="w-full rounded-2xl border border-gray-200 bg-white py-3.5 pe-4 ps-14 shadow-sm focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800"
          value={query}
          placeholder="Search for PIN, fridge, rewards…"
          onChange={e => { setQuery(e.target.value); setCategory('All') }}
        />
      </label>
      <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
        {['All', ...categories].map(topic => (
          <button
            key={topic}
            aria-pressed={category === topic}
            onClick={() => setCategory(topic)}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold ${category === topic
              ? 'accent-fill'
              : 'bg-white text-gray-700 hover:bg-indigo-100 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'}`}
          >{topic}</button>
        ))}
      </div>
      <p role="status" className="text-sm text-gray-600 dark:text-gray-300">
        {matches.length === 0 ? 'No matching questions. Try another topic or search term.' :
          `${matches.length} ${matches.length === 1 ? 'question' : 'questions'}`}
      </p>
      {!matches.length && (
        <button className="mt-3 font-bold underline" onClick={() => { setQuery(''); setCategory('All') }}>Clear filters</button>
      )}
      {categories.map(topic => {
        const items = matches.filter(item => item.category === topic)
        if (!items.length) return null
        return (
          <section key={topic} id={topic.toLowerCase().replaceAll(' ', '-')} className="mt-7 scroll-mt-32">
            <h2 className="mb-3 text-xl font-extrabold">{topic}</h2>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-800">
              {items.map(item => (
                <details key={item.question} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold hover:bg-indigo-50 focus-visible:outline-offset-[-3px] dark:hover:bg-gray-700">
                    {item.question}
                    <Plus aria-hidden className="size-5 shrink-0 text-indigo-600 group-open:rotate-45 dark:text-indigo-300" />
                  </summary>
                  <div className="px-5 pb-5 leading-relaxed text-gray-600 dark:text-gray-300">
                    <p>{item.answer}</p>
                    {item.guide && <Link className="mt-2 inline-block font-semibold underline" href={`/how-to#${item.guide}`}>View instructions</Link>}
                  </div>
                </details>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ValidityOscilloscope, ValidatorRelay } from './TokenValidationInstrument'
import { encodeTokenPart, strictTokenWindow, tokenBytes } from './tokenLaboratoryBytes'

const press = (name:string) => fireEvent.click(screen.getByRole('button',{name}))

it('encodes UTF-8 as unpadded Base64URL and models declared inclusive and exclusive boundaries',()=>{
  expect(tokenBytes('é')).toEqual(['c3','a9'])
  expect(encodeTokenPart('é')).toBe('w6k')
  expect(strictTokenWindow(99,0,true)).toBe('early')
  expect(strictTokenWindow(100,0,true)).toBe('inside')
  expect(strictTokenWindow(159,0,true)).toBe('inside')
  expect(strictTokenWindow(160,0,true)).toBe('expired')
  expect(strictTokenWindow(95,5,true)).toBe('inside')
  expect(strictTokenWindow(165,5,true)).toBe('expired')
  expect(strictTokenWindow(94,0,false)).toBe('inside')
})

it('requires all five independent observations to complete the validity exercise',()=>{
  const report=vi.fn()
  render(<ValidityOscilloscope report={report}/>)
  const move=(value:number)=>fireEvent.change(screen.getByRole('slider'),{target:{value}})
  move(99);press('Pin boundary evidence')
  move(100);press('Pin boundary evidence')
  move(160);press('Pin boundary evidence')
  move(98);press('Clock tolerance 0 s');press('Pin boundary evidence')
  expect(report).toHaveBeenLastCalledWith(false)
  press('Clock tolerance 5 s');press('nbf present');press('Pin boundary evidence')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('reveals a missing defaults prescription and requires the repaired control and negative outcomes',()=>{
  const report=vi.fn()
  render(<ValidatorRelay report={report}/>)
  press('Probe all five fixed claims sets')
  expect(screen.getByRole('status')).toHaveTextContent('wrong-issuer specimens pass')
  expect(report).toHaveBeenLastCalledWith(false)
  fireEvent.click(screen.getByRole('button',{name:/Timestamp \+ issuer/}))
  expect(screen.getByRole('status')).toHaveTextContent('clears')
  fireEvent.click(screen.getByRole('button',{name:/Required subject/}))
  press('Probe all five fixed claims sets')
  expect(screen.getByRole('status')).toHaveTextContent('four independent refusals')
  expect(report).toHaveBeenLastCalledWith(true)
})

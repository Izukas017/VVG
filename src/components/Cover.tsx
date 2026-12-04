import { useRef } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { fileToDataURL } from '../util'

/**
 * Portada a todo lo ancho que se funde con el fondo. Sin imagen, muestra un
 * fondo oscuro con la inicial dorada y un botón para subir una.
 */
export function Cover({ image, initial, onChange, height = 'h-[clamp(220px,34vh,380px)]', children }: {
  image: string | null | undefined
  initial?: string
  onChange: (dataUrl: string | null) => void
  height?: string
  children?: React.ReactNode
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  return (
    <div className={`group relative isolate ${height} overflow-hidden ${image ? 'cover-fade' : ''}`}>
      {image
        ? <img src={image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        : (
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(120%_90%_at_70%_0%,#2a2218_0%,#15120e_55%,#0f0d0b_100%)]">
            {initial && <span className="display absolute -top-10 right-[6%] select-none text-[clamp(12rem,30vw,22rem)] leading-none text-gold/[0.07]">{initial}</span>}
          </div>
        )}
      <div className="absolute right-4 top-4 z-10 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <button onClick={() => fileRef.current?.click()} className="btn bg-night/80 backdrop-blur-sm"><ImagePlus size={15} aria-hidden /> {image ? 'Cambiar portada' : 'Añadir portada'}</button>
        {image && <button aria-label="Quitar portada" onClick={() => onChange(null)} className="btn bg-night/80 px-2.5 backdrop-blur-sm"><Trash2 size={15} /></button>}
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={async e => {
        const f = e.target.files?.[0]
        if (f) onChange(await fileToDataURL(f, 1800))
        e.target.value = ''
      }} />
      <div className="absolute inset-x-0 bottom-0 z-10">{children}</div>
    </div>
  )
}

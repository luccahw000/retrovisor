"use client"

import { Fragment, useState, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { ChevronLeft, ChevronRight, Plus, Calendar, Clock, Grid3x3, List, Search, Filter, X } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// Calendário de eventos (21st.dev "event-manager"), adaptado ao Retrovisor:
// textos em português, "accent" trocado por surface-2 (aqui accent é o azul de destaque),
// semana começando no domingo corrigida e chaves de fragmento na visão semanal.

export interface Event {
  id: string
  title: string
  description?: string
  startTime: Date
  endTime: Date
  color: string
  category?: string
  attendees?: string[]
  tags?: string[]
}

export interface EventManagerProps {
  events?: Event[]
  onEventCreate?: (event: Omit<Event, "id"> & { id: string }) => void
  onEventUpdate?: (id: string, event: Partial<Event>) => void
  onEventDelete?: (id: string) => void
  categories?: string[]
  colors?: { name: string; value: string; bg: string; text: string }[]
  defaultView?: "month" | "week" | "day" | "list"
  className?: string
  availableTags?: string[]
}

const defaultColors = [
  { name: "Azul", value: "blue", bg: "bg-blue-500", text: "text-blue-700" },
  { name: "Verde", value: "green", bg: "bg-green-500", text: "text-green-700" },
  { name: "Roxo", value: "purple", bg: "bg-purple-500", text: "text-purple-700" },
  { name: "Laranja", value: "orange", bg: "bg-orange-500", text: "text-orange-700" },
  { name: "Rosa", value: "pink", bg: "bg-pink-500", text: "text-pink-700" },
  { name: "Vermelho", value: "red", bg: "bg-red-500", text: "text-red-700" },
]

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
const hora = (d: Date) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
const mesmoDia = (a: Date, b: Date) => a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()
const paraInput = (d?: Date) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "")

type View = "month" | "week" | "day" | "list"
type CorFn = (color: string) => { bg: string; text: string }

function FiltroMenu({ titulo, rotulo, itens, marcados, onChange }: { titulo: string; rotulo: string; itens: { valor: string; nome: string; bg?: string }[]; marcados: string[]; onChange: (v: string[]) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="flex-shrink-0 gap-2 whitespace-nowrap bg-transparent">
          <Filter className="h-4 w-4" />
          {rotulo}
          {marcados.length > 0 && <Badge variant="secondary" className="ml-1 h-5 px-1.5">{marcados.length}</Badge>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        <DropdownMenuLabel>{titulo}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {itens.map((i) => (
          <DropdownMenuCheckboxItem
            key={i.valor}
            checked={marcados.includes(i.valor)}
            onCheckedChange={(c) => onChange(c ? [...marcados, i.valor] : marcados.filter((x) => x !== i.valor))}
          >
            <div className="flex items-center gap-2">
              {i.bg && <div className={cn("h-3 w-3 rounded", i.bg)} />}
              {i.nome}
            </div>
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function EventManager({
  events: initialEvents = [],
  onEventCreate,
  onEventUpdate,
  onEventDelete,
  categories = ["Reunião", "Tarefa", "Lembrete", "Pessoal"],
  colors = defaultColors,
  defaultView = "month",
  className,
  availableTags = ["Importante", "Urgente"],
}: EventManagerProps) {
  const [events, setEvents] = useState<Event[]>(initialEvents)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<View>(defaultView)
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [draggedEvent, setDraggedEvent] = useState<Event | null>(null)
  const novoVazio = useCallback(
    (): Partial<Event> => ({ title: "", description: "", color: colors[0].value, category: categories[0], tags: [] }),
    [colors, categories],
  )
  const [newEvent, setNewEvent] = useState<Partial<Event>>(novoVazio)

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedColors, setSelectedColors] = useState<string[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        const ok =
          event.title.toLowerCase().includes(q) ||
          event.description?.toLowerCase().includes(q) ||
          event.category?.toLowerCase().includes(q) ||
          event.tags?.some((t) => t.toLowerCase().includes(q))
        if (!ok) return false
      }
      if (selectedColors.length > 0 && !selectedColors.includes(event.color)) return false
      if (selectedTags.length > 0 && !event.tags?.some((t) => selectedTags.includes(t))) return false
      if (selectedCategories.length > 0 && event.category && !selectedCategories.includes(event.category)) return false
      return true
    })
  }, [events, searchQuery, selectedColors, selectedTags, selectedCategories])

  const hasActiveFilters = selectedColors.length > 0 || selectedTags.length > 0 || selectedCategories.length > 0
  const clearFilters = () => {
    setSelectedColors([])
    setSelectedTags([])
    setSelectedCategories([])
    setSearchQuery("")
  }

  const abrirNovo = (inicio?: Date) => {
    const base = inicio ? new Date(inicio) : new Date()
    if (!inicio) base.setMinutes(0, 0, 0)
    setNewEvent({ ...novoVazio(), startTime: base, endTime: new Date(base.getTime() + 50 * 60000) })
    setIsCreating(true)
    setIsDialogOpen(true)
  }

  const handleCreateEvent = useCallback(() => {
    if (!newEvent.title || !newEvent.startTime || !newEvent.endTime) return
    const event: Event = {
      id: "u" + Math.random().toString(36).slice(2, 10),
      title: newEvent.title,
      description: newEvent.description,
      startTime: newEvent.startTime,
      endTime: newEvent.endTime,
      color: newEvent.color || colors[0].value,
      category: newEvent.category,
      attendees: newEvent.attendees,
      tags: newEvent.tags || [],
    }
    setEvents((prev) => [...prev, event])
    onEventCreate?.(event)
    setIsDialogOpen(false)
    setIsCreating(false)
    setNewEvent(novoVazio())
  }, [newEvent, colors, novoVazio, onEventCreate])

  const handleUpdateEvent = useCallback(() => {
    if (!selectedEvent) return
    setEvents((prev) => prev.map((e) => (e.id === selectedEvent.id ? selectedEvent : e)))
    onEventUpdate?.(selectedEvent.id, selectedEvent)
    setIsDialogOpen(false)
    setSelectedEvent(null)
  }, [selectedEvent, onEventUpdate])

  const handleDeleteEvent = useCallback(
    (id: string) => {
      setEvents((prev) => prev.filter((e) => e.id !== id))
      onEventDelete?.(id)
      setIsDialogOpen(false)
      setSelectedEvent(null)
    },
    [onEventDelete],
  )

  const handleDrop = useCallback(
    (date: Date, h?: number) => {
      if (!draggedEvent) return
      const duration = draggedEvent.endTime.getTime() - draggedEvent.startTime.getTime()
      const start = new Date(date)
      if (h !== undefined) start.setHours(h, 0, 0, 0)
      else start.setHours(draggedEvent.startTime.getHours(), draggedEvent.startTime.getMinutes(), 0, 0)
      const updated = { ...draggedEvent, startTime: start, endTime: new Date(start.getTime() + duration) }
      setEvents((prev) => prev.map((e) => (e.id === draggedEvent.id ? updated : e)))
      onEventUpdate?.(draggedEvent.id, updated)
      setDraggedEvent(null)
    },
    [draggedEvent, onEventUpdate],
  )

  const navigateDate = useCallback(
    (direction: "prev" | "next") => {
      setCurrentDate((prev) => {
        const d = new Date(prev)
        const s = direction === "next" ? 1 : -1
        if (view === "month") d.setMonth(prev.getMonth() + s)
        else if (view === "week") d.setDate(prev.getDate() + 7 * s)
        else if (view === "day") d.setDate(prev.getDate() + s)
        return d
      })
    },
    [view],
  )

  const getColorClasses = useCallback<CorFn>((v) => colors.find((c) => c.value === v) || colors[0], [colors])

  const toggleTag = (tag: string) => {
    const alterna = (tags?: string[]) => (tags?.includes(tag) ? tags.filter((t) => t !== tag) : [...(tags || []), tag])
    if (isCreating) setNewEvent((p) => ({ ...p, tags: alterna(p.tags) }))
    else setSelectedEvent((p) => (p ? { ...p, tags: alterna(p.tags) } : null))
  }

  const abrir = (event: Event) => {
    setSelectedEvent(event)
    setIsCreating(false)
    setIsDialogOpen(true)
  }
  const dnd = { onDragStart: setDraggedEvent, onDragEnd: () => setDraggedEvent(null), onDrop: handleDrop, getColorClasses }

  const titulo =
    view === "month"
      ? currentDate.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
      : view === "week"
        ? `Semana de ${currentDate.toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}`
        : view === "day"
          ? currentDate.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
          : "Todos os eventos"

  const alvo = isCreating ? newEvent : selectedEvent
  const setAlvo = (patch: Partial<Event>) => (isCreating ? setNewEvent((p) => ({ ...p, ...patch })) : setSelectedEvent((p) => (p ? { ...p, ...patch } : null)))

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <h2 className="text-xl font-semibold sm:text-2xl">{titulo.charAt(0).toUpperCase() + titulo.slice(1)}</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Anterior" onClick={() => navigateDate("prev")} className="h-8 w-8"><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>Hoje</Button>
            <Button variant="outline" size="icon" aria-label="Próximo" onClick={() => navigateDate("next")} className="h-8 w-8"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="sm:hidden">
            <Select value={view} onValueChange={(v) => setView(v as View)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="month">Mês</SelectItem>
                <SelectItem value="week">Semana</SelectItem>
                <SelectItem value="day">Dia</SelectItem>
                <SelectItem value="list">Lista</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="hidden items-center gap-1 rounded-lg border bg-background p-1 sm:flex">
            {([["month", "Mês", Calendar], ["week", "Semana", Grid3x3], ["day", "Dia", Clock], ["list", "Lista", List]] as const).map(([v, nome, Icon]) => (
              <Button key={v} variant={view === v ? "secondary" : "ghost"} size="sm" onClick={() => setView(v)} className="h-8">
                <Icon className="h-4 w-4" />
                <span className="ml-1">{nome}</span>
              </Button>
            ))}
          </div>
          <Button onClick={() => abrirNovo()} className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Novo evento
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar aluno, instrutor ou evento" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
          {searchQuery && (
            <Button variant="ghost" size="icon" aria-label="Limpar busca" className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2" onClick={() => setSearchQuery("")}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="flex gap-2 overflow-x-auto pb-1">
            <FiltroMenu titulo="Filtrar por cor" rotulo="Cores" marcados={selectedColors} onChange={setSelectedColors} itens={colors.map((c) => ({ valor: c.value, nome: c.name, bg: c.bg }))} />
            <FiltroMenu titulo="Filtrar por etiqueta" rotulo="Etiquetas" marcados={selectedTags} onChange={setSelectedTags} itens={availableTags.map((t) => ({ valor: t, nome: t }))} />
            <FiltroMenu titulo="Filtrar por tipo" rotulo="Tipos" marcados={selectedCategories} onChange={setSelectedCategories} itens={categories.map((c) => ({ valor: c, nome: c }))} />
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="flex-shrink-0 gap-2 whitespace-nowrap">
                <X className="h-4 w-4" />
                Limpar
              </Button>
            )}
          </div>
        </div>
      </div>

      {view === "month" && <MonthView currentDate={currentDate} events={filteredEvents} onEventClick={abrir} {...dnd} />}
      {view === "week" && <WeekView currentDate={currentDate} events={filteredEvents} onEventClick={abrir} {...dnd} />}
      {view === "day" && <DayView currentDate={currentDate} events={filteredEvents} onEventClick={abrir} {...dnd} />}
      {view === "list" && <ListView events={filteredEvents} onEventClick={abrir} getColorClasses={getColorClasses} />}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isCreating ? "Novo evento" : "Detalhes do evento"}</DialogTitle>
            <DialogDescription>{isCreating ? "Adicione uma aula, prova ou compromisso à agenda" : "Veja e edite o evento"}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ev-title">Título</Label>
              <Input id="ev-title" value={alvo?.title ?? ""} onChange={(e) => setAlvo({ title: e.target.value })} placeholder="Ex.: Aula · Ana (Marcos)" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ev-desc">Descrição</Label>
              <Textarea id="ev-desc" value={alvo?.description ?? ""} onChange={(e) => setAlvo({ description: e.target.value })} placeholder="Observações" rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ev-start">Início</Label>
                <Input id="ev-start" type="datetime-local" value={paraInput(alvo?.startTime)} onChange={(e) => e.target.value && setAlvo({ startTime: new Date(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ev-end">Fim</Label>
                <Input id="ev-end" type="datetime-local" value={paraInput(alvo?.endTime)} onChange={(e) => e.target.value && setAlvo({ endTime: new Date(e.target.value) })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ev-cat">Tipo</Label>
                <Select value={alvo?.category} onValueChange={(v) => setAlvo({ category: v })}>
                  <SelectTrigger id="ev-cat"><SelectValue placeholder="Escolha" /></SelectTrigger>
                  <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ev-color">Cor</Label>
                <Select value={alvo?.color} onValueChange={(v) => setAlvo({ color: v })}>
                  <SelectTrigger id="ev-color"><SelectValue placeholder="Escolha" /></SelectTrigger>
                  <SelectContent>
                    {colors.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        <div className="flex items-center gap-2"><div className={cn("h-4 w-4 rounded", c.bg)} />{c.name}</div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Etiquetas</Label>
              <div className="flex flex-wrap gap-2">
                {availableTags.map((tag) => (
                  <Badge key={tag} variant={alvo?.tags?.includes(tag) ? "default" : "outline"} className="cursor-pointer transition-all hover:scale-105" onClick={() => toggleTag(tag)}>
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            {!isCreating && (
              <Button variant="destructive" onClick={() => selectedEvent && handleDeleteEvent(selectedEvent.id)}>Excluir</Button>
            )}
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); setIsCreating(false); setSelectedEvent(null) }}>Cancelar</Button>
            <Button onClick={isCreating ? handleCreateEvent : handleUpdateEvent} disabled={isCreating && (!newEvent.title || !newEvent.startTime || !newEvent.endTime)}>
              {isCreating ? "Criar" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function EventCard({ event, onEventClick, onDragStart, onDragEnd, getColorClasses, variant = "default" }: {
  event: Event
  onEventClick: (e: Event) => void
  onDragStart: (e: Event) => void
  onDragEnd: () => void
  getColorClasses: CorFn
  variant?: "default" | "compact" | "detailed"
}) {
  const [hover, setHover] = useState(false)
  const cor = getColorClasses(event.color)
  const duracao = () => {
    const diff = event.endTime.getTime() - event.startTime.getTime()
    const h = Math.floor(diff / 3600000)
    const m = Math.floor((diff % 3600000) / 60000)
    return h > 0 ? `${h}h ${m}min` : `${m}min`
  }
  const comum = {
    draggable: true,
    onDragStart: () => onDragStart(event),
    onDragEnd,
    onClick: () => onEventClick(event),
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
  }

  if (variant === "detailed") {
    return (
      <div {...comum} className={cn("cursor-pointer rounded-lg p-3 text-white transition-all duration-300", cor.bg, hover && "scale-[1.02] shadow-xl ring-2 ring-white/50")}>
        <div className="font-semibold">{event.title}</div>
        {event.description && <div className="mt-1 line-clamp-2 text-sm opacity-90">{event.description}</div>}
        <div className="mt-2 flex items-center gap-2 text-xs opacity-80">
          <Clock className="h-3 w-3" />
          {hora(event.startTime)} - {hora(event.endTime)}
        </div>
        {hover && (
          <div className="mt-2 flex flex-wrap gap-1">
            {event.category && <Badge variant="secondary" className="text-xs">{event.category}</Badge>}
            {event.tags?.map((t) => <Badge key={t} variant="outline" className="border-white/60 text-xs text-white">{t}</Badge>)}
          </div>
        )}
      </div>
    )
  }

  const compact = variant === "compact"
  return (
    <div {...comum} className="relative cursor-pointer">
      <div className={cn("truncate rounded text-white transition-all duration-200", compact ? "px-1.5 py-0.5 text-xs font-medium" : "px-2 py-1 text-xs font-medium", cor.bg, hover && "z-10 scale-105 shadow-lg")}>
        {compact ? `${hora(event.startTime)} ${event.title}` : event.title}
      </div>
      {hover && (
        <div className={cn("absolute left-0 top-full z-50 mt-1", compact ? "w-64" : "w-72")}>
          <Card className="border-2 p-3 shadow-xl">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-semibold leading-tight">{event.title}</h4>
                <div className={cn("h-3 w-3 flex-shrink-0 rounded-full", cor.bg)} />
              </div>
              {event.description && <p className="line-clamp-2 text-xs text-muted-foreground">{event.description}</p>}
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span>{hora(event.startTime)} - {hora(event.endTime)}</span>
                <span className="text-[10px]">({duracao()})</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {event.category && <Badge variant="secondary" className="h-5 text-[10px]">{event.category}</Badge>}
                {event.tags?.map((t) => <Badge key={t} variant="outline" className="h-5 text-[10px]">{t}</Badge>)}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

type ViewProps = {
  currentDate: Date
  events: Event[]
  onEventClick: (e: Event) => void
  onDragStart: (e: Event) => void
  onDragEnd: () => void
  onDrop: (date: Date, hour?: number) => void
  getColorClasses: CorFn
}

function MonthView({ currentDate, events, onEventClick, onDragStart, onDragEnd, onDrop, getColorClasses }: ViewProps) {
  const first = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
  const start = new Date(first)
  start.setDate(start.getDate() - start.getDay())
  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
  const doDia = (date: Date) => events.filter((e) => mesmoDia(new Date(e.startTime), date)).sort((a, b) => a.startTime.getTime() - b.startTime.getTime())

  return (
    <Card className="overflow-hidden">
      <div className="grid grid-cols-7 border-b">
        {DIAS.map((d) => (
          <div key={d} className="border-r p-2 text-center text-xs font-medium last:border-r-0 sm:text-sm">
            <span className="hidden sm:inline">{d}</span>
            <span className="sm:hidden">{d.charAt(0)}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day, i) => {
          const dayEvents = doDia(day)
          const doMes = day.getMonth() === currentDate.getMonth()
          const hoje = mesmoDia(day, new Date())
          return (
            <div
              key={i}
              className={cn("min-h-20 border-b border-r p-1 transition-colors sm:min-h-28 sm:p-2", (i + 1) % 7 === 0 && "border-r-0", !doMes && "bg-muted/60", "hover:bg-surface-2")}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(day)}
            >
              <div className={cn("mb-1 flex h-5 w-5 items-center justify-center rounded-full text-xs sm:h-6 sm:w-6 sm:text-sm", hoje && "bg-primary font-semibold text-primary-foreground")}>{day.getDate()}</div>
              <div className="space-y-1">
                {dayEvents.slice(0, 3).map((ev) => (
                  <EventCard key={ev.id} event={ev} onEventClick={onEventClick} onDragStart={onDragStart} onDragEnd={onDragEnd} getColorClasses={getColorClasses} variant="compact" />
                ))}
                {dayEvents.length > 3 && <div className="text-[10px] text-muted-foreground sm:text-xs">+{dayEvents.length - 3} eventos</div>}
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function WeekView({ currentDate, events, onEventClick, onDragStart, onDragEnd, onDrop, getColorClasses }: ViewProps) {
  const startOfWeek = new Date(currentDate)
  startOfWeek.setDate(currentDate.getDate() - currentDate.getDay())
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek)
    d.setDate(startOfWeek.getDate() + i)
    return d
  })
  const hours = Array.from({ length: 24 }, (_, i) => i)
  const doDiaHora = (date: Date, h: number) => events.filter((e) => mesmoDia(new Date(e.startTime), date) && new Date(e.startTime).getHours() === h)

  return (
    <Card className="max-h-[720px] overflow-auto">
      <div className="sticky top-0 z-20 grid grid-cols-8 border-b bg-background">
        <div className="border-r p-2 text-center text-xs font-medium sm:text-sm">Hora</div>
        {weekDays.map((day) => (
          <div key={day.toISOString()} className="border-r p-2 text-center text-xs font-medium last:border-r-0 sm:text-sm">
            <div>{day.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}</div>
            <div className="text-[10px] text-muted-foreground sm:text-xs">{day.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "")}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-8">
        {hours.map((h) => (
          <Fragment key={h}>
            <div className="border-b border-r p-1 text-[10px] text-muted-foreground sm:p-2 sm:text-xs">{h.toString().padStart(2, "0")}:00</div>
            {weekDays.map((day) => (
              <div
                key={`${day.toISOString()}-${h}`}
                className="min-h-12 border-b border-r p-0.5 transition-colors last:border-r-0 hover:bg-surface-2 sm:min-h-14 sm:p-1"
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => onDrop(day, h)}
              >
                <div className="space-y-1">
                  {doDiaHora(day, h).map((ev) => (
                    <EventCard key={ev.id} event={ev} onEventClick={onEventClick} onDragStart={onDragStart} onDragEnd={onDragEnd} getColorClasses={getColorClasses} variant="default" />
                  ))}
                </div>
              </div>
            ))}
          </Fragment>
        ))}
      </div>
    </Card>
  )
}

function DayView({ currentDate, events, onEventClick, onDragStart, onDragEnd, onDrop, getColorClasses }: ViewProps) {
  const hours = Array.from({ length: 24 }, (_, i) => i)
  const doHora = (h: number) => events.filter((e) => mesmoDia(new Date(e.startTime), currentDate) && new Date(e.startTime).getHours() === h)
  return (
    <Card className="max-h-[720px] overflow-auto">
      {hours.map((h) => (
        <div key={h} className="flex border-b last:border-b-0" onDragOver={(e) => e.preventDefault()} onDrop={() => onDrop(currentDate, h)}>
          <div className="w-14 flex-shrink-0 border-r p-2 text-xs text-muted-foreground sm:w-20 sm:p-3 sm:text-sm">{h.toString().padStart(2, "0")}:00</div>
          <div className="min-h-14 flex-1 p-1 transition-colors hover:bg-surface-2 sm:min-h-16 sm:p-2">
            <div className="space-y-2">
              {doHora(h).map((ev) => (
                <EventCard key={ev.id} event={ev} onEventClick={onEventClick} onDragStart={onDragStart} onDragEnd={onDragEnd} getColorClasses={getColorClasses} variant="detailed" />
              ))}
            </div>
          </div>
        </div>
      ))}
    </Card>
  )
}

function ListView({ events, onEventClick, getColorClasses }: { events: Event[]; onEventClick: (e: Event) => void; getColorClasses: CorFn }) {
  const sorted = [...events].sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
  const grupos = sorted.reduce(
    (acc, ev) => {
      const k = ev.startTime.toLocaleDateString("pt-BR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })
      ;(acc[k] ||= []).push(ev)
      return acc
    },
    {} as Record<string, Event[]>,
  )
  return (
    <Card className="p-3 sm:p-4">
      <div className="max-h-[720px] space-y-6 overflow-auto">
        {Object.entries(grupos).map(([data, evs]) => (
          <div key={data} className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground sm:text-sm">{data.charAt(0).toUpperCase() + data.slice(1)}</h3>
            <div className="space-y-2">
              {evs.map((ev) => {
                const cor = getColorClasses(ev.color)
                return (
                  <div key={ev.id} onClick={() => onEventClick(ev)} className="group cursor-pointer rounded-lg border bg-card p-3 transition-all hover:shadow-md sm:p-4">
                    <div className="flex items-start gap-2 sm:gap-3">
                      <div className={cn("mt-1 h-2.5 w-2.5 rounded-full sm:h-3 sm:w-3", cor.bg)} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <h4 className="truncate text-sm font-semibold transition-colors group-hover:text-primary sm:text-base">{ev.title}</h4>
                            {ev.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground sm:text-sm">{ev.description}</p>}
                          </div>
                          {ev.category && <Badge variant="secondary" className="w-fit text-xs">{ev.category}</Badge>}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground sm:gap-4 sm:text-xs">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {hora(ev.startTime)} - {hora(ev.endTime)}
                          </div>
                          {ev.tags?.map((t) => <Badge key={t} variant="outline" className="h-4 text-[10px] sm:h-5 sm:text-xs">{t}</Badge>)}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
        {sorted.length === 0 && <div className="py-12 text-center text-sm text-muted-foreground sm:text-base">Nenhum evento encontrado</div>}
      </div>
    </Card>
  )
}

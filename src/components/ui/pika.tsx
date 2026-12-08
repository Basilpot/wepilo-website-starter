import * as React from "react"
import { PikaIcon } from "@pikaicons/react"
import * as P from "@pikaicons/core-free"

/**
 * Pikaicons under the lucide-react names shadcn components import, so `shadcn add`
 * output only needs its import line changed to "./pika".
 */
type Props = React.ComponentProps<"svg">
const make = (icon: typeof P.ChevronDownIcon) => {
  const Icon = (props: Props) => <PikaIcon icon={icon} size={16} {...props} />
  return Icon
}

export const ChevronDownIcon = make(P.ChevronDownIcon)
export const ChevronUpIcon = make(P.ChevronUpIcon)
export const ChevronLeftIcon = make(P.ChevronLeftIcon)
export const ChevronRightIcon = make(P.ChevronRightIcon)
export const CheckIcon = make(P.CheckTickCircleIcon)
export const MoreHorizontalIcon = make(P.ThreeDotsMenuHorizontalIcon)
export const XIcon = make(P.MultipleCrossCancelIcon)
export const SearchIcon = make(P.SearchIcon)
export const CheckboxCheckedIcon = make(P.CheckTickSquareSolidIcon)

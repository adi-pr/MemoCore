import Form from "next/form"
import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ALL_REPOSITORIES, type RepositoryOption } from "@/lib/repositories"

type SearchFormProps = {
  query: string
  repositoryId: string | null
  repositories: RepositoryOption[]
}

/** A GET form, so every search has its own URL. */
export function SearchForm({
  query,
  repositoryId,
  repositories,
}: SearchFormProps) {
  return (
    <Form
      action="/search"
      role="search"
      className="flex flex-col gap-2 sm:flex-row"
      // Reset the fields when the URL changes, e.g. on back navigation.
      key={`${query}\0${repositoryId}`}
    >
      <InputGroup className="flex-1">
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput
          name="q"
          type="search"
          aria-label="Search"
          placeholder="Search your notes"
          defaultValue={query}
          autoFocus={!query}
          required
        />
      </InputGroup>
      <Select name="repository" defaultValue={repositoryId ?? ALL_REPOSITORIES}>
        <SelectTrigger aria-label="Repositories to search" className="sm:w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="end">
          <SelectGroup>
            <SelectItem value={ALL_REPOSITORIES}>All repositories</SelectItem>
          </SelectGroup>
          {repositories.length > 0 && <SelectSeparator />}
          <SelectGroup>
            {repositories.map((repository) => (
              <SelectItem key={repository.id} value={repository.id}>
                {repository.fullName}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <Button type="submit">Search</Button>
    </Form>
  )
}

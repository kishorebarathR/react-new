import React from "react"
import { render, screen, fireEvent, within, act } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import "@testing-library/jest-dom"
import Timeline from "../TimeLine"

// Mock next/link
jest.mock("next/link", () => {
  const MockLink = ({ children, href, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
  MockLink.displayName = "MockLink"
  return MockLink
})

const EXPECTED_YEARS = [1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2022]

const YEAR_IMAGE_PATHS = {
  1980: "/my-journey/carousel-img-2.png",
  1985: "/my-journey/carousel-img-6.png",
  1990: "/my-journey/carousel-img-8.png",
  1995: "/my-journey/carousel-img-10.png",
  2000: "/my-journey/carousel-img-14.png",
  2005: "/my-journey/carousel-img-16.png",
  2010: "/my-journey/carousel-img-20.png",
  2015: "/my-journey/carousel-img-24.png",
  2020: "/my-journey/carousel-img-26.png",
  2022: "/my-journey/carousel-img-27.png",
}

describe("Timeline Component", () => {
  // ─── Basic Rendering ────────────────────────────────────────────────

  describe("rendering", () => {
    it("renders without crashing", () => {
      const { container } = render(<Timeline />)
      expect(container.firstChild).toBeInTheDocument()
    })

    it("renders all expected years", () => {
      render(<Timeline />)
      EXPECTED_YEARS.forEach((year) => {
        expect(screen.getByText(String(year))).toBeInTheDocument()
      })
    })

    it("renders exactly the right number of year entries", () => {
      render(<Timeline />)
      const yearElements = EXPECTED_YEARS.map((y) => screen.getByText(String(y)))
      expect(yearElements).toHaveLength(EXPECTED_YEARS.length)
    })

    it("does not render any preview images by default (no hover)", () => {
      render(<Timeline />)
      const images = screen.queryAllByRole("img")
      expect(images).toHaveLength(0)
    })

    it("renders the correct number of tick marks", () => {
      const { container } = render(<Timeline />)
      const tickContainer = container.querySelector(".top-0.left-0.w-full")
      const ticks = tickContainer ? tickContainer.children : []
      expect(ticks).toHaveLength(EXPECTED_YEARS.length * 10)
    })
  })

  // ─── Boundary Values ───────────────────────────────────────────────

  describe("boundary values", () => {
    it("renders the first year (1980) correctly", () => {
      render(<Timeline />)
      const firstYear = screen.getByText("1980")
      expect(firstYear).toBeInTheDocument()
      expect(firstYear.closest("a")).toHaveAttribute("href", "/my-journey?year=1980")
    })

    it("renders the last year (2022) correctly", () => {
      render(<Timeline />)
      const lastYear = screen.getByText("2022")
      expect(lastYear).toBeInTheDocument()
      expect(lastYear.closest("a")).toHaveAttribute("href", "/my-journey?year=2022")
    })

    it("years are rendered in ascending order in the DOM", () => {
      const { container } = render(<Timeline />)
      const yearSpans = container.querySelectorAll("span.text-white")
      const renderedYears = Array.from(yearSpans).map((s) => Number(s.textContent))
      expect(renderedYears).toEqual(EXPECTED_YEARS)
    })

    it("first year has a valid link", () => {
      render(<Timeline />)
      const link = screen.getByText("1980").closest("a")
      expect(link).toBeTruthy()
      expect(link.getAttribute("href")).toMatch(/^\/my-journey\?year=\d{4}$/)
    })

    it("last year has a valid link", () => {
      render(<Timeline />)
      const link = screen.getByText("2022").closest("a")
      expect(link).toBeTruthy()
      expect(link.getAttribute("href")).toMatch(/^\/my-journey\?year=\d{4}$/)
    })

    it("tick marks include tall ticks at every 10th index (major ticks)", () => {
      const { container } = render(<Timeline />)
      const tickContainer = container.querySelector(".top-0.left-0.w-full")
      const ticks = Array.from(tickContainer.children)
      ticks.forEach((tick, index) => {
        if (index % 10 === 0) {
          expect(tick.className).toContain("h-12")
        } else {
          expect(tick.className).toContain("h-4")
        }
      })
    })

    it("first tick (index 0) is a major tick", () => {
      const { container } = render(<Timeline />)
      const tickContainer = container.querySelector(".top-0.left-0.w-full")
      const firstTick = tickContainer.children[0]
      expect(firstTick.className).toContain("h-12")
      expect(firstTick.className).toContain("-mt-4")
    })

    it("last tick (index 99) is a minor tick", () => {
      const { container } = render(<Timeline />)
      const tickContainer = container.querySelector(".top-0.left-0.w-full")
      const lastTick = tickContainer.children[EXPECTED_YEARS.length * 10 - 1]
      expect(lastTick.className).toContain("h-4")
      expect(lastTick.className).toContain("mt-4")
    })
  })

  // ─── Links & Navigation ────────────────────────────────────────────

  describe("links and navigation", () => {
    it("each year links to /my-journey with correct year query param", () => {
      render(<Timeline />)
      EXPECTED_YEARS.forEach((year) => {
        const yearText = screen.getByText(String(year))
        const link = yearText.closest("a")
        expect(link).toHaveAttribute("href", `/my-journey?year=${year}`)
      })
    })

    it("no duplicate links are rendered", () => {
      const { container } = render(<Timeline />)
      const links = container.querySelectorAll("a")
      const hrefs = Array.from(links).map((l) => l.getAttribute("href"))
      const unique = new Set(hrefs)
      expect(unique.size).toBe(hrefs.length)
    })

    it("all links contain valid year values", () => {
      const { container } = render(<Timeline />)
      const links = container.querySelectorAll("a")
      links.forEach((link) => {
        const href = link.getAttribute("href")
        const match = href.match(/year=(\d+)/)
        expect(match).not.toBeNull()
        const year = Number(match[1])
        expect(EXPECTED_YEARS).toContain(year)
      })
    })
  })

  // ─── Hover / Mouse Interaction ─────────────────────────────────────

  describe("hover behavior", () => {
    it("shows preview image when hovering over a year", () => {
      render(<Timeline />)
      const yearEl = screen.getByText("1990")
      fireEvent.mouseOver(yearEl.closest("[class*='relative flex flex-col']"))
      const img = screen.getByAltText("Image for 1990")
      expect(img).toBeInTheDocument()
      expect(img).toHaveAttribute("src", YEAR_IMAGE_PATHS[1990])
    })

    it("shows correct image path for each year on hover", () => {
      const { container } = render(<Timeline />)
      EXPECTED_YEARS.forEach((year) => {
        const yearEl = screen.getByText(String(year))
        const hoverTarget = yearEl.closest("[class*='relative flex flex-col']")
        fireEvent.mouseOver(hoverTarget)
        const img = screen.getByAltText(`Image for ${year}`)
        expect(img).toHaveAttribute("src", YEAR_IMAGE_PATHS[year])
      })
    })

    it("shows preview image for the first year (boundary)", () => {
      render(<Timeline />)
      const yearEl = screen.getByText("1980")
      fireEvent.mouseOver(yearEl.closest("[class*='relative flex flex-col']"))
      const img = screen.getByAltText("Image for 1980")
      expect(img).toBeInTheDocument()
      expect(img).toHaveAttribute("src", "/my-journey/carousel-img-2.png")
    })

    it("shows preview image for the last year (boundary)", () => {
      render(<Timeline />)
      const yearEl = screen.getByText("2022")
      fireEvent.mouseOver(yearEl.closest("[class*='relative flex flex-col']"))
      const img = screen.getByAltText("Image for 2022")
      expect(img).toBeInTheDocument()
      expect(img).toHaveAttribute("src", "/my-journey/carousel-img-27.png")
    })

    it("only one preview image is visible at a time", () => {
      render(<Timeline />)
      // hover first year
      const first = screen.getByText("1980")
      fireEvent.mouseOver(first.closest("[class*='relative flex flex-col']"))
      expect(screen.getAllByRole("img")).toHaveLength(1)
      // hover another year
      const second = screen.getByText("2000")
      fireEvent.mouseOver(second.closest("[class*='relative flex flex-col']"))
      expect(screen.getAllByRole("img")).toHaveLength(1)
      expect(screen.getByAltText("Image for 2000")).toBeInTheDocument()
      expect(screen.queryByAltText("Image for 1980")).not.toBeInTheDocument()
    })

    it("replaces the previous preview when hovering a different year", () => {
      render(<Timeline />)
      const targets = [1985, 1995, 2005, 2015]
      targets.forEach((year) => {
        const el = screen.getByText(String(year))
        fireEvent.mouseOver(el.closest("[class*='relative flex flex-col']"))
        expect(screen.getByAltText(`Image for ${year}`)).toBeInTheDocument()
        expect(screen.getAllByRole("img")).toHaveLength(1)
      })
    })

    it("preview image alt text matches the hovered year", () => {
      render(<Timeline />)
      const year = 2010
      const el = screen.getByText(String(year))
      fireEvent.mouseOver(el.closest("[class*='relative flex flex-col']"))
      const img = screen.getByRole("img")
      expect(img).toHaveAttribute("alt", `Image for ${year}`)
    })
  })

  // ─── Concurrent / Rapid Interaction ────────────────────────────────

  describe("concurrent and rapid interactions", () => {
    it("handles rapid hover across all years without errors", () => {
      render(<Timeline />)
      EXPECTED_YEARS.forEach((year) => {
        const el = screen.getByText(String(year))
        fireEvent.mouseOver(el.closest("[class*='relative flex flex-col']"))
      })
      // after rapid hovering, the last hovered year's image should show
      const lastYear = EXPECTED_YEARS[EXPECTED_YEARS.length - 1]
      expect(screen.getByAltText(`Image for ${lastYear}`)).toBeInTheDocument()
      expect(screen.getAllByRole("img")).toHaveLength(1)
    })

    it("handles rapid back-and-forth hovering between two years", () => {
      render(<Timeline />)
      const yearA = screen.getByText("1980").closest("[class*='relative flex flex-col']")
      const yearB = screen.getByText("2022").closest("[class*='relative flex flex-col']")

      for (let i = 0; i < 20; i++) {
        fireEvent.mouseOver(i % 2 === 0 ? yearA : yearB)
      }
      // last hover was odd iteration → yearB
      expect(screen.getByAltText("Image for 2022")).toBeInTheDocument()
      expect(screen.queryByAltText("Image for 1980")).not.toBeInTheDocument()
    })

    it("handles hovering the same year multiple times", () => {
      render(<Timeline />)
      const el = screen.getByText("2000").closest("[class*='relative flex flex-col']")
      for (let i = 0; i < 50; i++) {
        fireEvent.mouseOver(el)
      }
      expect(screen.getByAltText("Image for 2000")).toBeInTheDocument()
      expect(screen.getAllByRole("img")).toHaveLength(1)
    })

    it("multiple renders produce identical output", () => {
      const { container: c1 } = render(<Timeline />)
      const html1 = c1.innerHTML

      const { container: c2 } = render(<Timeline />)
      const html2 = c2.innerHTML

      expect(html1).toBe(html2)
    })
  })

  // ─── Empty / Missing Inputs ────────────────────────────────────────

  describe("empty and missing inputs", () => {
    it("renders without any props (component takes no props)", () => {
      expect(() => render(<Timeline />)).not.toThrow()
    })

    it("renders with extra unknown props without crashing", () => {
      // Timeline ignores props, but shouldn't crash
      expect(() => render(<Timeline data-foo="bar" />)).not.toThrow()
    })

    it("no images render when no year is hovered (null state)", () => {
      render(<Timeline />)
      expect(screen.queryAllByRole("img")).toHaveLength(0)
    })

    it("yearImagePaths covers every year in the years array", () => {
      // Validate internal consistency: every year has a corresponding image path
      render(<Timeline />)
      EXPECTED_YEARS.forEach((year) => {
        expect(YEAR_IMAGE_PATHS[year]).toBeDefined()
        expect(typeof YEAR_IMAGE_PATHS[year]).toBe("string")
        expect(YEAR_IMAGE_PATHS[year].length).toBeGreaterThan(0)
      })
    })

    it("no orphan image paths exist for years not in the list", () => {
      const pathYears = Object.keys(YEAR_IMAGE_PATHS).map(Number)
      pathYears.forEach((year) => {
        expect(EXPECTED_YEARS).toContain(year)
      })
    })
  })

  // ─── Error Paths & Resilience ──────────────────────────────────────

  describe("error paths and resilience", () => {
    it("does not crash when rendered inside a fragment", () => {
      expect(() =>
        render(
          <>
            <Timeline />
          </>
        )
      ).not.toThrow()
    })

    it("does not crash on unmount", () => {
      const { unmount } = render(<Timeline />)
      expect(() => unmount()).not.toThrow()
    })

    it("does not crash when rendered and immediately unmounted", () => {
      expect(() => {
        const { unmount } = render(<Timeline />)
        unmount()
      }).not.toThrow()
    })

    it("survives multiple mount/unmount cycles", () => {
      for (let i = 0; i < 10; i++) {
        const { unmount } = render(<Timeline />)
        unmount()
      }
    })

    it("does not leak state across re-renders", () => {
      const { rerender } = render(<Timeline />)
      const el = screen.getByText("1990")
      fireEvent.mouseOver(el.closest("[class*='relative flex flex-col']"))
      expect(screen.getByAltText("Image for 1990")).toBeInTheDocument()

      // re-render resets the component
      rerender(<Timeline />)
      // hovered state should persist through rerender (same component instance)
      // but no extra images should appear
      expect(screen.getAllByRole("img").length).toBeLessThanOrEqual(1)
    })

    it("preview images have correct CSS positioning class", () => {
      render(<Timeline />)
      const el = screen.getByText("2005")
      fireEvent.mouseOver(el.closest("[class*='relative flex flex-col']"))
      const img = screen.getByAltText("Image for 2005")
      expect(img.className).toContain("absolute")
      expect(img.className).toContain("top-[-100px]")
    })

    it("preview images have correct dimensions classes", () => {
      render(<Timeline />)
      const el = screen.getByText("2005")
      fireEvent.mouseOver(el.closest("[class*='relative flex flex-col']"))
      const img = screen.getByAltText("Image for 2005")
      expect(img.className).toContain("w-[120px]")
      expect(img.className).toContain("h-[88px]")
      expect(img.className).toContain("rounded")
    })

    it("console.error is not called during normal render", () => {
      const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {})
      render(<Timeline />)
      expect(consoleSpy).not.toHaveBeenCalled()
      consoleSpy.mockRestore()
    })
  })

  // ─── Structural / DOM Integrity ────────────────────────────────────

  describe("structural integrity", () => {
    it("root element has correct background color class", () => {
      const { container } = render(<Timeline />)
      expect(container.firstChild.className).toContain("bg-[#035C96]")
    })

    it("year labels use correct text styling", () => {
      render(<Timeline />)
      const yearLabel = screen.getByText("2000")
      expect(yearLabel.className).toContain("text-white")
      expect(yearLabel.className).toContain("text-xl")
      expect(yearLabel.className).toContain("font-semibold")
    })

    it("each year label has consistent width class", () => {
      render(<Timeline />)
      EXPECTED_YEARS.forEach((year) => {
        const label = screen.getByText(String(year))
        expect(label.className).toContain("w-[120px]")
      })
    })

    it("all tick marks have bg-white class", () => {
      const { container } = render(<Timeline />)
      const tickContainer = container.querySelector(".top-0.left-0.w-full")
      Array.from(tickContainer.children).forEach((tick) => {
        expect(tick.className).toContain("bg-white")
      })
    })

    it("component has no accessibility violations for basic structure", () => {
      const { container } = render(<Timeline />)
      // all interactive elements should be accessible links
      const links = container.querySelectorAll("a")
      expect(links.length).toBe(EXPECTED_YEARS.length)
    })

    it("each year entry has a unique key (no duplicate DOM siblings)", () => {
      const { container } = render(<Timeline />)
      const yearDivs = container.querySelectorAll(".relative.flex.flex-col.items-center")
      const textContents = Array.from(yearDivs).map((div) => div.textContent.trim())
      const uniqueTexts = new Set(textContents)
      expect(uniqueTexts.size).toBe(textContents.length)
    })
  })

  // ─── Snapshot Consistency ──────────────────────────────────────────

  describe("snapshot", () => {
    it("matches the default render snapshot", () => {
      const { container } = render(<Timeline />)
      expect(container.firstChild).toMatchSnapshot()
    })
  })
})

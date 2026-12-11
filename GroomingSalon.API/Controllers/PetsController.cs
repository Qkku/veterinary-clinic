
using System.Security.Claims;
using System.ComponentModel.DataAnnotations;
using GroomingSalon.API.Data;
using GroomingSalon.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GroomingSalon.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PetsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public PetsController(ApplicationDbContext context)
    {
        _context = context;
    }

    private bool TryGetUserId(out uint userId) =>
        uint.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);

    [HttpGet]
    public async Task<IActionResult> GetPets()
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var pets = await _context.Pets
            .Where(p => p.UserId == userId)
            .Select(p => new
            {
                p.Id,
                p.UserId,
                p.Name,
                p.Age,
                p.Breed,
                p.Type,
                p.Notes,
                p.ImageUrl,
                p.CreatedAt
            })
            .ToListAsync();

        return Ok(pets);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetPet(uint id)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var pet = await _context.Pets
            .Where(p => p.Id == id && p.UserId == userId)
            .Select(p => new
            {
                p.Id,
                p.UserId,
                p.Name,
                p.Age,
                p.Breed,
                p.Type,
                p.Notes,
                p.ImageUrl,
                p.CreatedAt
            })
            .FirstOrDefaultAsync();

        return pet == null ? NotFound() : Ok(pet);
    }

    [HttpPost]
    public async Task<IActionResult> CreatePet(PetCreateDto dto)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (dto.Type is not ("cat" or "dog"))
            return BadRequest(new
            {
                message = "Тип питомца должен быть cat или dog."
            });

        var pet = new Pet
        {
            UserId = userId,
            Name = dto.Name.Trim(),
            Age = dto.Age,
            Breed = dto.Breed?.Trim(),
            Type = dto.Type,
            Notes = dto.Notes?.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _context.Pets.Add(pet);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetPet),
            new { id = pet.Id },
            new
            {
                pet.Id,
                pet.UserId,
                pet.Name,
                pet.Age,
                pet.Breed,
                pet.Type,
                pet.Notes,
                pet.ImageUrl,
                pet.CreatedAt
            });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdatePet(
        uint id,
        PetUpdateDto dto)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var pet = await _context.Pets
            .FirstOrDefaultAsync(p =>
                p.Id == id && p.UserId == userId);

        if (pet == null)
            return NotFound();

        if (dto.Type is not ("cat" or "dog"))
            return BadRequest(new
            {
                message = "Тип питомца должен быть cat или dog."
            });

        pet.Name = dto.Name.Trim();
        pet.Age = dto.Age;
        pet.Breed = dto.Breed?.Trim();
        pet.Type = dto.Type;
        pet.Notes = dto.Notes?.Trim();

        await _context.SaveChangesAsync();

        return Ok(new
        {
            pet.Id,
            pet.UserId,
            pet.Name,
            pet.Age,
            pet.Breed,
            pet.Type,
            pet.Notes,
            pet.ImageUrl,
            pet.CreatedAt
        });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeletePet(uint id)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var pet = await _context.Pets
            .FirstOrDefaultAsync(p =>
                p.Id == id && p.UserId == userId);

        if (pet == null)
            return NotFound();

        _context.Pets.Remove(pet);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}

public class PetCreateDto
{
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;

    public byte? Age { get; set; }

    [StringLength(100)]
    public string? Breed { get; set; }

    [Required]
    [RegularExpression("^(cat|dog)$")]
    public string Type { get; set; } = "dog";

    public string? Notes { get; set; }
}

public class PetUpdateDto : PetCreateDto
{
}

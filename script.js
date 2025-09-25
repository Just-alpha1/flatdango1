document.addEventListener('DOMContentLoaded', () => {
  const filmsList = document.getElementById('films');
  const title = document.getElementById('title');
  const poster = document.getElementById('poster');
  const description = document.getElementById('description');
  const runtime = document.getElementById('runtime');
  const showtime = document.getElementById('showtime');
  const availableTickets = document.getElementById('available-tickets');
  const buyTicketBtn = document.getElementById('buy-ticket');

  filmsList.innerHTML = '';

  fetch('http://localhost:3000/films/1')
    .then(response => {
      if (!response.ok) throw new Error(`Failed to fetch first movie: ${response.status}`);
      return response.json();
    })
    .then(movie => displayMovieDetails(movie))
    .catch(error => {
      console.error('Error loading first movie:', error.message);
      alert('Failed to load movie details. Check console.');
    });

  fetch('http://localhost:3000/films')
    .then(response => {
      if (!response.ok) throw new Error(`Failed to fetch movies: ${response.status}`);
      return response.json();
    })
    .then(movies => {
      movies.forEach(movie => {
        const li = document.createElement('li');
        li.className = 'film item';
        li.dataset.id = movie.id;
        li.textContent = movie.title;

        if (movie.capacity - movie.tickets_sold === 0) {
          li.classList.add('sold-out');
        }

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteFilm(movie.id, li);
        });
        li.appendChild(deleteBtn);

        li.addEventListener('click', () => {
          fetch(`http://localhost:3000/films/${movie.id}`)
            .then(response => {
              if (!response.ok) throw new Error(`Failed to fetch movie ${movie.id}: ${response.status}`);
              return response.json();
            })
            .then(movie => displayMovieDetails(movie))
            .catch(error => {
              console.error('Error loading movie details:', error.message);
              alert('Failed to load movie details. Check console.');
            });
        });

        filmsList.appendChild(li);
      });
    })
    .catch(error => {
      console.error('Error loading movie list:', error.message);
      alert('Failed to load movie list. Check console.');
    });

  function displayMovieDetails(movie) {
    title.textContent = movie.title;
    poster.src = movie.poster;
    poster.alt = `${movie.title} Poster`;
    description.textContent = movie.description;
    runtime.textContent = movie.runtime;
    showtime.textContent = movie.showtime;

    const ticketsAvailable = movie.capacity - movie.tickets_sold;
    availableTickets.textContent = ticketsAvailable;

    buyTicketBtn.textContent = ticketsAvailable > 0 ? 'Buy Ticket' : 'Sold Out';
    buyTicketBtn.disabled = ticketsAvailable === 0;

    buyTicketBtn.removeEventListener('click', buyTicketHandler);
    buyTicketBtn.addEventListener('click', () => buyTicketHandler(movie));
  }

  function buyTicketHandler(movie) {
    buyTicket(movie);
  }

  function buyTicket(movie) {
    const newTicketsSold = movie.tickets_sold + 1;
    console.log('Attempting to buy ticket for:', movie.title, 'New tickets sold:', newTicketsSold);

    fetch(`http://localhost:3000/films/${movie.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tickets_sold: newTicketsSold })
    })
      .then(response => {
        if (!response.ok) {
          throw new Error(`PATCH failed: ${response.status} - ${response.statusText}`);
        }
        return response.json();
      })
      .then(updatedMovie => {
        console.log('PATCH successful, updated movie:', updatedMovie);

        return fetch('http://localhost:3000/tickets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ film_id: updatedMovie.id, number_of_tickets: 1 })
        }).then(response => {
          if (!response.ok) {
            throw new Error(`POST failed: ${response.status} - ${response.statusText}`);
          }
          return updatedMovie;
        });
      })
      .then(updatedMovie => {
        displayMovieDetails(updatedMovie);

        const filmItem = filmsList.querySelector(`li[data-id='${updatedMovie.id}']`);
        if (filmItem && updatedMovie.capacity - updatedMovie.tickets_sold === 0) {
          filmItem.classList.add('sold-out');
        }
      })
      .catch(error => {
        console.error('Buy ticket failed:', error.message);
        alert('Failed to buy ticket. Check console for details.');
      });
  }

  function deleteFilm(id, li) {
    fetch(`http://localhost:3000/films/${id}`, {
      method: 'DELETE'
    })
      .then(response => {
        if (!response.ok) throw new Error(`DELETE failed: ${response.status}`);
        li.remove();
      })
      .catch(error => {
        console.error('Error deleting film:', error.message);
        alert('Failed to delete film. Check console.');
      });
  }
});
async function handleSignUp(event) {
  event.preventDefault(); 

  const signupDetails = {
    name: event.target.name.value,
    email: event.target.email.value,
    password: event.target.password.value,
    phone: event.target.phone.value,
  };

  try {
    const response = await axios.post('http://localhost:3000/user/signup', signupDetails);
    
    if (response.status === 201) {
      alert('Signup successful!');
      window.location.href = '/login';
    }
  } catch (err) {
    console.error(err);
    alert(err.response?.data?.message || 'Something went wrong during signup.');
  }
}


async function handleLogin(event) {
  event.preventDefault();

  const messageEl = document.getElementById('message-box');
  messageEl.textContent = '';

  const loginId = event.target.identifier.value.trim();
  
  const isEmail = loginId.includes("@");

  const loginDetails = {
    ...(isEmail ? {email : loginId} : {phone : loginId}),
    password: event.target.password.value
  };

  console.log(loginDetails);

  try {
    const response = await axios.post('http://localhost:3000/user/login', loginDetails);

    if (response.status === 200) {
      messageEl.style.color = 'green';
      messageEl.textContent = response.data.message;

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("email", response.data.email);
      
      localStorage.removeItem('currentPage');
      localStorage.removeItem('rowsPerPage');

      setTimeout(() => {
        window.location.href = '../chat'; 
      }, 1000);
    }
  } catch (err) {
    messageEl.style.color = 'red';

    if (err.response && (err.response.status === 401 || err.response.status === 404)) {
      messageEl.textContent = err.response.data.message;
    } else {
      console.error(err);
      messageEl.textContent = 'Something went wrong. Please try again.';
    }
  }
}

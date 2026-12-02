import * as readline from "readline";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, resolve));
}

class Contact {
  name: string;
  phone: string;
  email: string;

  constructor(name: string, phone: string, email: string) {
    this.name = name;
    this.phone = phone;
    this.email = email;
  }

  toString(): string {
    return `Name: ${this.name}, Phone: ${this.phone}, Email: ${this.email}`;
  }
}

class AddressBook {
  private contacts: Contact[] = [];

  addContact(contact: Contact): boolean {
    const isDuplicate = this.contacts.some((c) => c.phone === contact.phone);
    if (isDuplicate) {
      return false;
    }
    this.contacts.push(contact);
    return true;
  }

  deleteContact(phone: string): boolean {
    const index = this.contacts.findIndex((c) => c.phone === phone);
    if (index === -1) {
      return false;
    }
    this.contacts.splice(index, 1);
    return true;
  }

  searchByName(name: string): Contact[] {
    return this.contacts.filter((c) =>
      c.name.toLowerCase().includes(name.toLowerCase())
    );
  }

  listAll(): Contact[] {
    return this.contacts;
  }
}

async function showMenu(): Promise<string> {
  console.log("\n----- Address Book -----");
  console.log("1. Add Contact");
  console.log("2. View All Contacts");
  console.log("3. Search Contact");
  console.log("4. Delete Contact");
  console.log("5. Exit");
  return ask("Choose an option: ");
}

async function main() {
  const addressBook = new AddressBook();
  let running = true;

  while (running) {
    const choice = await showMenu();

    if (choice === "1") {
      const name = await ask("Enter name: ");
      const phone = await ask("Enter phone: ");
      const email = await ask("Enter email: ");
      const added = addressBook.addContact(new Contact(name, phone, email));
      console.log(
        added
          ? "Contact added."
          : "Duplicate! A contact with this phone number already exists."
      );
    } else if (choice === "2") {
      const contacts = addressBook.listAll();
      if (contacts.length === 0) {
        console.log("Address book is empty.");
      } else {
        contacts.forEach((c) => console.log(c.toString()));
      }
    } else if (choice === "3") {
      const name = await ask("Enter name to search: ");
      const results = addressBook.searchByName(name);
      if (results.length === 0) {
        console.log("No matching contact found.");
      } else {
        results.forEach((c) => console.log(c.toString()));
      }
    } else if (choice === "4") {
      const phone = await ask("Enter phone number to delete: ");
      const deleted = addressBook.deleteContact(phone);
      console.log(deleted ? "Contact deleted." : "No contact found with that phone number.");
    } else if (choice === "5") {
      running = false;
    } else {
      console.log("Invalid option. Try again.");
    }
  }

  console.log("Goodbye!");
  rl.close();
}

main();